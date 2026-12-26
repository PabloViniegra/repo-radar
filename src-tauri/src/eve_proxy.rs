//! Local loopback HTTP proxy for Eve agent requests.
//!
//! Deployed Eve channels (`/eve/v1/*`) do not send CORS preflight headers for
//! browser/WebView origins (`http://localhost:1420`, `tauri://localhost`).
//! This proxy listens on `127.0.0.1:<ephemeral>` and forwards `/eve/*` traffic
//! with streaming chunked responses so `eve/vue` and `eve/client` work cleanly
//! from the WebView without requiring CORS changes on the Vercel deployment.

use std::fmt::Write as _;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

use reqwest::{StatusCode, Url};

use crate::auth::AuthError;

const MAX_HEADER_BYTES: u64 = 16 * 1024;
const MAX_HEADER_COUNT: usize = 64;
const MAX_BODY_BYTES: usize = 10 * 1024 * 1024;
const MAX_CONCURRENT_CONNS: usize = 32;
const READ_TIMEOUT: Duration = Duration::from_secs(15);
const WRITE_TIMEOUT: Duration = Duration::from_secs(30);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(15);

const STRIP_REQ_HEADERS: &[&str] = &[
    "host", "origin", "referer", "connection", "content-length", "accept-encoding",
];

const STRIP_RESP_HEADERS: &[&str] = &[
    "transfer-encoding", "content-length", "connection", "keep-alive",
    "content-encoding", "cache-control", "access-control-allow-origin", "access-control-expose-headers",
];

/// Vite dev server. Any local page could sit on that port once the app is installed, so release builds leave it out.
#[cfg(debug_assertions)]
const DEV_ORIGINS: &[&str] = &["http://localhost:1420", "http://127.0.0.1:1420"];
#[cfg(not(debug_assertions))]
const DEV_ORIGINS: &[&str] = &[];

const ALLOWED_ORIGINS: &[&str] = &[
    "tauri://localhost",
    "https://tauri.localhost",
    "http://tauri.localhost",
];

struct ProxyState {
    port: u16,
    /// Each target keeps its index for the life of the process, so checking one server never redirects a conversation open with another.
    targets: Mutex<Vec<Url>>,
    client: reqwest::Client,
    active_conns: AtomicUsize,
}

struct ConnGuard(&'static AtomicUsize);

impl Drop for ConnGuard {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::AcqRel);
    }
}

static PROXY: OnceLock<ProxyState> = OnceLock::new();
static INIT_LOCK: Mutex<()> = Mutex::new(());

fn allowed_origin(origin: Option<&str>) -> Result<Option<&'static str>, ()> {
    match origin {
        None => Ok(None),
        Some(value) => ALLOWED_ORIGINS
            .iter()
            .chain(DEV_ORIGINS)
            .copied()
            .find(|&allowed| allowed.eq_ignore_ascii_case(value))
            .map(Some)
            .ok_or(()),
    }
}

fn validate_target(raw: &str) -> Result<Url, AuthError> {
    let trimmed = raw.trim().trim_end_matches('/');
    let parsed = Url::parse(trimmed).map_err(|_| AuthError::GitHub("URL del agente Eve no válida".into()))?;
    let host = parsed.host_str().unwrap_or("");
    let is_local = host.eq_ignore_ascii_case("localhost") || host == "127.0.0.1";
    let valid_scheme = parsed.scheme() == "https" || (parsed.scheme() == "http" && is_local);

    if !valid_scheme || host.is_empty() {
        return Err(AuthError::GitHub("URL del agente Eve no válida".into()));
    }

    Ok(parsed)
}

fn resolve_upstream_url(target: &Url, path: &str) -> Option<Url> {
    if !path.starts_with("/eve/") || path.starts_with("//") || path.contains("://") {
        return None;
    }

    let base = match target.path().trim_end_matches('/') {
        "/eve" | "/eve/v1" => "",
        other => other,
    };
    // A named agent is mounted at `/eve/<name>` and serves `/eve/<name>/v1/...`, without a second `/eve`.
    let is_named_mount = base.strip_prefix("/eve/").is_some_and(|name| !name.contains('/'));
    let (forwarded, required) = if is_named_mount {
        (path.strip_prefix("/eve")?, format!("{base}/"))
    } else {
        (path, format!("{base}/eve/"))
    };
    let joined = target.join(&format!("{base}{forwarded}")).ok()?;

    if joined.origin() != target.origin() || !joined.path().starts_with(&required) {
        return None;
    }

    Some(joined)
}

/// Splits `/<target index>/eve/...` into the index and the path to forward.
fn split_target_index(path: &str) -> Option<(usize, &str)> {
    let rest = path.strip_prefix('/')?;
    let slash = rest.find('/')?;

    Some((rest[..slash].parse().ok()?, &rest[slash..]))
}

/// Blocks DNS rebinding: a hostile page can resolve its own domain to 127.0.0.1, but not change the Host it sends.
fn is_loopback_host(host: Option<&str>, port: u16) -> bool {
    host.and_then(|value| value.rsplit_once(':')).is_some_and(|(name, value)| {
        (name == "127.0.0.1" || name.eq_ignore_ascii_case("localhost")) && value.parse() == Ok(port)
    })
}

fn ensure_proxy() -> Result<&'static ProxyState, AuthError> {
    if let Some(state) = PROXY.get() {
        return Ok(state);
    }

    let _guard = INIT_LOCK
        .lock()
        .map_err(|_| AuthError::GitHub("Error sincronizando el proxy local de Eve".into()))?;

    if let Some(state) = PROXY.get() {
        return Ok(state);
    }

    let client = reqwest::Client::builder()
        .user_agent("repo-radar-desktop")
        .redirect(reqwest::redirect::Policy::none())
        .connect_timeout(CONNECT_TIMEOUT)
        .build()?;
    let listener = TcpListener::bind("127.0.0.1:0")
        .map_err(|e| AuthError::GitHub(format!("No se pudo iniciar el proxy local de Eve: {e}")))?;
    let port = listener
        .local_addr()
        .map_err(|e| AuthError::GitHub(format!("Error leyendo puerto del proxy: {e}")))?
        .port();

    let state = PROXY.get_or_init(|| ProxyState {
        port,
        targets: Mutex::new(Vec::new()),
        client,
        active_conns: AtomicUsize::new(0),
    });

    std::thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            if state.active_conns.fetch_add(1, Ordering::AcqRel) >= MAX_CONCURRENT_CONNS {
                state.active_conns.fetch_sub(1, Ordering::AcqRel);
                let mut rejected = stream;
                let _ = write_simple_error(&mut rejected, 503, "Service Unavailable", None, "Too many connections");
                continue;
            }

            std::thread::spawn(move || {
                let _conn = ConnGuard(&state.active_conns);
                let _ = handle_connection(state, stream);
            });
        }
    });

    Ok(state)
}

fn cors_origin_lines(origin: Option<&str>) -> String {
    match origin {
        Some(o) => format!("Access-Control-Allow-Origin: {o}\r\nVary: Origin\r\n"),
        None => String::new(),
    }
}

fn write_cors_preflight(stream: &mut TcpStream, origin: Option<&str>) -> std::io::Result<()> {
    let origin_lines = cors_origin_lines(origin);
    let response = format!(
        "HTTP/1.1 204 No Content\r\n\
         {origin_lines}\
         Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n\
         Access-Control-Allow-Headers: authorization, content-type, accept, x-eve-session-id\r\n\
         Access-Control-Max-Age: 86400\r\n\
         Content-Length: 0\r\n\
         Connection: close\r\n\r\n"
    );
    stream.write_all(response.as_bytes())?;
    stream.flush()
}

fn write_simple_error(
    stream: &mut TcpStream,
    status: u16,
    reason: &str,
    origin: Option<&str>,
    body: &str,
) -> std::io::Result<()> {
    let origin_lines = cors_origin_lines(origin);
    let response = format!(
        "HTTP/1.1 {status} {reason}\r\n\
         {origin_lines}\
         Content-Type: text/plain; charset=utf-8\r\n\
         Content-Length: {}\r\n\
         Connection: close\r\n\r\n\
         {body}",
        body.len()
    );
    stream.write_all(response.as_bytes())?;
    stream.flush()
}

fn handle_connection(state: &'static ProxyState, mut stream: TcpStream) -> std::io::Result<()> {
    let _ = stream.set_read_timeout(Some(READ_TIMEOUT));
    let _ = stream.set_write_timeout(Some(WRITE_TIMEOUT));

    let cloned = stream.try_clone()?;
    let mut reader = BufReader::new(cloned);
    let mut header_budget = MAX_HEADER_BYTES;

    let mut request_line = String::new();
    let read_req = (&mut reader).take(header_budget).read_line(&mut request_line)?;

    if read_req == 0 {
        return Ok(());
    }

    if !request_line.ends_with('\n') {
        return write_simple_error(&mut stream, 431, "Request Header Fields Too Large", None, "Request line too large");
    }

    header_budget = header_budget.saturating_sub(read_req as u64);

    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let path = parts.next().unwrap_or("").to_string();

    let mut headers: Vec<(String, String)> = Vec::new();
    let mut content_length: usize = 0;
    let mut is_chunked_request = false;
    let mut request_origin: Option<String> = None;
    let mut request_host: Option<String> = None;

    loop {
        if headers.len() >= MAX_HEADER_COUNT || header_budget == 0 {
            return write_simple_error(&mut stream, 431, "Request Header Fields Too Large", None, "Too many headers");
        }

        let mut line = String::new();
        let n = (&mut reader).take(header_budget).read_line(&mut line)?;

        if n == 0 {
            break;
        }

        if !line.ends_with('\n') {
            return write_simple_error(&mut stream, 431, "Request Header Fields Too Large", None, "Header too large");
        }

        header_budget = header_budget.saturating_sub(n as u64);
        let trimmed = line.trim_end_matches(['\r', '\n']);

        if trimmed.is_empty() {
            break;
        }

        if let Some((name, value)) = trimmed.split_once(':') {
            let key = name.trim().to_string();
            let val = value.trim().to_string();

            if key.eq_ignore_ascii_case("content-length") {
                match val.parse::<usize>() {
                    Ok(len) if len <= MAX_BODY_BYTES => content_length = len,
                    Ok(_) => return write_simple_error(&mut stream, 413, "Payload Too Large", None, "Body exceeds limit"),
                    Err(_) => return write_simple_error(&mut stream, 400, "Bad Request", None, "Invalid Content-Length"),
                }
            } else if key.eq_ignore_ascii_case("transfer-encoding") && val.to_ascii_lowercase().contains("chunked") {
                is_chunked_request = true;
            } else if key.eq_ignore_ascii_case("origin") {
                request_origin = Some(val.clone());
            } else if key.eq_ignore_ascii_case("host") {
                request_host = Some(val.clone());
            }

            headers.push((key, val));
        }
    }

    if !is_loopback_host(request_host.as_deref(), state.port) {
        return write_simple_error(&mut stream, 403, "Forbidden", None, "Host not allowed");
    }

    let Ok(matched_origin) = allowed_origin(request_origin.as_deref()) else {
        return write_simple_error(&mut stream, 403, "Forbidden", None, "Origin not allowed");
    };

    if method.eq_ignore_ascii_case("OPTIONS") {
        return write_cors_preflight(&mut stream, matched_origin);
    }

    if is_chunked_request {
        return write_simple_error(&mut stream, 501, "Not Implemented", matched_origin, "Chunked request bodies unsupported");
    }

    let Ok(targets) = state.targets.lock().map(|guard| guard.clone()) else {
        return write_simple_error(&mut stream, 502, "Bad Gateway", matched_origin, "Target lock error");
    };

    let upstream = split_target_index(&path)
        .and_then(|(index, eve_path)| resolve_upstream_url(targets.get(index)?, eve_path));

    let Some(upstream_url) = upstream else {
        return write_simple_error(&mut stream, 403, "Forbidden", matched_origin, "Only /eve/* paths are proxied");
    };

    let mut body = vec![0u8; content_length];

    if content_length > 0 {
        reader.read_exact(&mut body)?;
    }

    tauri::async_runtime::block_on(async move {
        let Ok(req_method) = reqwest::Method::from_bytes(method.as_bytes()) else {
            let _ = write_simple_error(&mut stream, 405, "Method Not Allowed", matched_origin, "Invalid method");
            return;
        };

        let mut req = state.client.request(req_method, upstream_url);

        for (key, val) in &headers {
            if STRIP_REQ_HEADERS.iter().any(|h| key.eq_ignore_ascii_case(h)) {
                continue;
            }

            req = req.header(key.as_str(), val.as_str());
        }

        if !body.is_empty() {
            req = req.body(body);
        }

        let mut resp = match req.send().await {
            Ok(r) => r,
            Err(e) => {
                let _ = write_simple_error(&mut stream, 502, "Bad Gateway", matched_origin, &e.to_string());
                return;
            }
        };

        let status = resp.status();

        if status.is_redirection() && status != StatusCode::NOT_MODIFIED {
            let _ = write_simple_error(&mut stream, 502, "Bad Gateway", matched_origin, "El servidor de Eve redirige a otra dirección. Configura la dirección final.");
            return;
        }

        let reason = status.canonical_reason().unwrap_or("OK");
        let bodiless = method.eq_ignore_ascii_case("HEAD")
            || status.is_informational()
            || status == StatusCode::NO_CONTENT
            || status == StatusCode::NOT_MODIFIED;

        let mut forwarded_headers = String::new();
        let mut exposed_names: Vec<String> = Vec::new();
        let mut has_content_type = false;

        for (name, value) in resp.headers() {
            let key = name.as_str();

            if STRIP_RESP_HEADERS.iter().any(|h| key.eq_ignore_ascii_case(h)) {
                continue;
            }

            if let Ok(val) = value.to_str() {
                if val.contains('\r') || val.contains('\n') {
                    continue;
                }

                if key.eq_ignore_ascii_case("content-type") {
                    has_content_type = true;
                }

                let _ = write!(forwarded_headers, "{key}: {val}\r\n");
                exposed_names.push(key.to_string());
            }
        }

        if !bodiless && !has_content_type {
            forwarded_headers.push_str("content-type: application/octet-stream\r\n");
        }

        let origin_lines = cors_origin_lines(matched_origin);
        let expose_line = if matched_origin.is_some() && !exposed_names.is_empty() {
            format!("Access-Control-Expose-Headers: {}\r\n", exposed_names.join(", "))
        } else {
            String::new()
        };

        let framing_line = if bodiless {
            "Content-Length: 0\r\n"
        } else {
            "Transfer-Encoding: chunked\r\n"
        };

        let head = format!(
            "HTTP/1.1 {} {reason}\r\n\
             {origin_lines}\
             {expose_line}\
             {forwarded_headers}\
             Cache-Control: no-cache\r\n\
             {framing_line}\
             Connection: close\r\n\r\n",
            status.as_u16()
        );

        if stream.write_all(head.as_bytes()).is_err() || stream.flush().is_err() {
            return;
        }

        if bodiless {
            return;
        }

        loop {
            match resp.chunk().await {
                Ok(Some(chunk)) => {
                    if chunk.is_empty() {
                        continue;
                    }

                    let prefix = format!("{:x}\r\n", chunk.len());

                    if stream.write_all(prefix.as_bytes()).is_err()
                        || stream.write_all(&chunk).is_err()
                        || stream.write_all(b"\r\n").is_err()
                        || stream.flush().is_err()
                    {
                        return;
                    }
                }
                Ok(None) => {
                    let _ = stream.write_all(b"0\r\n\r\n");
                    let _ = stream.flush();
                    return;
                }
                Err(_) => {
                    // Close without terminating 0-chunk so the client detects stream truncation.
                    return;
                }
            }
        }
    });

    Ok(())
}

/// Start (or reuse) the local CORS-free Eve proxy and return the base URL that forwards to `target_url`.
#[tauri::command]
pub fn eve_proxy_url(target_url: String) -> Result<String, AuthError> {
    let validated = validate_target(&target_url)?;
    let state = ensure_proxy()?;

    let mut targets = state
        .targets
        .lock()
        .map_err(|_| AuthError::GitHub("Error sincronizando el proxy local de Eve".into()))?;

    let index = targets.iter().position(|known| *known == validated).unwrap_or_else(|| {
        targets.push(validated);
        targets.len() - 1
    });

    Ok(format!("http://127.0.0.1:{}/{index}", state.port))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_allowed_targets() {
        assert!(validate_target("https://github-manager-eve.vercel.app/").is_ok());
        assert!(validate_target("http://localhost:2000").is_ok());
        assert!(validate_target("http://127.0.0.1:2000").is_ok());
        assert!(validate_target("http://localhost.evil.com").is_err());
        assert!(validate_target("http://127.0.0.1.evil.com").is_err());
        assert!(validate_target("http://github-manager-eve.vercel.app").is_err());
    }

    #[test]
    fn blocks_path_traversal_and_host_override() {
        let target = validate_target("https://github-manager-eve.vercel.app").unwrap();
        assert_eq!(
            resolve_upstream_url(&target, "/eve/v1/session?follow=1").unwrap().as_str(),
            "https://github-manager-eve.vercel.app/eve/v1/session?follow=1"
        );
        assert!(resolve_upstream_url(&target, "/eve/../../admin").is_none());
        assert!(resolve_upstream_url(&target, "//evil.com/eve/v1/session").is_none());
        assert!(resolve_upstream_url(&target, "/admin").is_none());
    }

    #[test]
    fn keeps_the_base_path_of_the_target() {
        let target = validate_target("https://example.com/agents/radar/").unwrap();
        assert_eq!(
            resolve_upstream_url(&target, "/eve/v1/health").unwrap().as_str(),
            "https://example.com/agents/radar/eve/v1/health"
        );
        assert!(resolve_upstream_url(&target, "/eve/../../../eve/v1/health").is_none());
        assert!(resolve_upstream_url(&target, "/eve/%2e%2e/%2e%2e/admin").is_none());
    }

    #[test]
    fn maps_eve_mounts_like_the_sdk() {
        let resolve = |raw: &str, path: &str| {
            resolve_upstream_url(&validate_target(raw).unwrap(), path).map(|url| url.path().to_owned())
        };
        assert_eq!(resolve("https://example.com/eve", "/eve/v1/health").unwrap(), "/eve/v1/health");
        assert_eq!(resolve("https://example.com/eve/v1", "/eve/v1/health").unwrap(), "/eve/v1/health");
        assert_eq!(resolve("https://example.com/eve/bot", "/eve/v1/health").unwrap(), "/eve/bot/v1/health");
        assert!(resolve("https://example.com/eve/bot", "/eve/../other/v1/health").is_none());
    }

    #[test]
    fn splits_the_target_index() {
        assert_eq!(split_target_index("/3/eve/v1/health?x=1"), Some((3, "/eve/v1/health?x=1")));
        assert_eq!(split_target_index("/eve/v1/health"), None);
        assert_eq!(split_target_index("/3"), None);
    }

    #[test]
    fn only_accepts_loopback_hosts() {
        assert!(is_loopback_host(Some("127.0.0.1:4000"), 4000));
        assert!(is_loopback_host(Some("localhost:4000"), 4000));
        assert!(!is_loopback_host(Some("127.0.0.1:4001"), 4000));
        assert!(!is_loopback_host(Some("evil.example:4000"), 4000));
        assert!(!is_loopback_host(None, 4000));
    }

    /// Sends one raw request through a real proxy and returns the raw response.
    fn request(proxy: &str, path: &str, host: Option<&str>) -> String {
        let url = Url::parse(proxy).unwrap();
        let address = format!("127.0.0.1:{}", url.port().unwrap());
        let mut stream = TcpStream::connect(&address).unwrap();
        let base = url.path();
        let host = host.unwrap_or(&address);
        write!(stream, "GET {base}{path} HTTP/1.1\r\nHost: {host}\r\nAuthorization: Bearer key\r\n\r\n").unwrap();
        let mut response = String::new();
        stream.read_to_string(&mut response).unwrap();
        response
    }

    /// Answers every request with `response` and counts them.
    fn upstream(response: &'static str) -> (String, &'static AtomicUsize) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
        let hits: &'static AtomicUsize = Box::leak(Box::new(AtomicUsize::new(0)));

        std::thread::spawn(move || {
            for mut stream in listener.incoming().flatten() {
                hits.fetch_add(1, Ordering::SeqCst);
                let mut reader = BufReader::new(stream.try_clone().unwrap());
                let mut line = String::new();
                while reader.read_line(&mut line).unwrap() > 2 {
                    line.clear();
                }
                let _ = stream.write_all(response.as_bytes());
            }
        });

        (url, hits)
    }

    #[test]
    fn keeps_each_connection_on_its_own_target() {
        let (first, _) = upstream("HTTP/1.1 200 OK\r\nContent-Length: 5\r\nConnection: close\r\n\r\nfirst");
        let (second, _) = upstream("HTTP/1.1 200 OK\r\nContent-Length: 6\r\nConnection: close\r\n\r\nsecond");
        let first_proxy = eve_proxy_url(first.clone()).unwrap();
        let second_proxy = eve_proxy_url(second).unwrap();

        assert!(request(&first_proxy, "/eve/v1/health", None).contains("first"));
        assert!(request(&second_proxy, "/eve/v1/health", None).contains("second"));
        assert_eq!(eve_proxy_url(first).unwrap(), first_proxy);
        assert!(request(&first_proxy, "/eve/v1/health", Some("evil.example")).starts_with("HTTP/1.1 403"));
    }

    #[test]
    fn does_not_follow_redirects() {
        let (elsewhere, hits) = upstream("HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        let response = format!("HTTP/1.1 302 Found\r\nLocation: {elsewhere}/\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        let (server, _) = upstream(Box::leak(response.into_boxed_str()));

        assert!(request(&eve_proxy_url(server).unwrap(), "/eve/v1/health", None).starts_with("HTTP/1.1 502"));
        assert_eq!(hits.load(Ordering::SeqCst), 0);
    }

    #[test]
    fn restricts_cors_origins_to_webview() {
        assert_eq!(allowed_origin(Some("http://localhost:1420")), Ok(Some("http://localhost:1420")));
        assert_eq!(allowed_origin(Some("tauri://localhost")), Ok(Some("tauri://localhost")));
        assert_eq!(allowed_origin(None), Ok(None));
        assert!(allowed_origin(Some("https://evil.example")).is_err());
    }
}
