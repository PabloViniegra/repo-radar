//! GitHub authentication.
//!
//! - OAuth Device Flow runs here (not in the webview) because GitHub's
//!   `github.com/login/*` endpoints do not send CORS headers.
//! - The token is stored in the OS keychain (macOS Keychain, Windows
//!   Credential Manager, Secret Service on Linux), never in localStorage.

use std::time::Duration;

use serde::{Deserialize, Serialize};
use serde_json::Value;

const KEYRING_SERVICE: &str = "dev.reporadar.desktop";
const KEYRING_ACCOUNT: &str = "github-token";
const KEYRING_EVE_ACCOUNT: &str = "eve-token";
const DEVICE_CODE_URL: &str = "https://github.com/login/device/code";
const ACCESS_TOKEN_URL: &str = "https://github.com/login/oauth/access_token";
const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const REQUEST_TIMEOUT: Duration = Duration::from_secs(30);
const DEVICE_GRANT: &str = "urn:ietf:params:oauth:grant-type:device_code";

#[derive(Debug, thiserror::Error)]
pub enum AuthError {
    #[error("Error de red: {0}")]
    Http(#[from] reqwest::Error),
    #[error("Error del llavero: {0}")]
    Keyring(#[from] keyring::Error),
    #[error("{0}")]
    GitHub(String),
}

// Tauri commands must return serializable errors.
impl Serialize for AuthError {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DeviceCode {
    pub device_code: String,
    pub user_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
    pub interval: u64,
}

#[derive(Debug, Serialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum PollResult {
    Pending,
    SlowDown { interval: u64 },
    Success,
    Expired,
    Denied,
}

fn keyring_entry(account: &str) -> Result<keyring::Entry, AuthError> {
    Ok(keyring::Entry::new(KEYRING_SERVICE, account)?)
}

fn read_secret(account: &str) -> Result<Option<String>, AuthError> {
    match keyring_entry(account)?.get_password() {
        Ok(token) => Ok(Some(token)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.into()),
    }
}

fn write_secret(account: &str, secret: &str) -> Result<(), AuthError> {
    Ok(keyring_entry(account)?.set_password(secret)?)
}

fn delete_secret(account: &str) -> Result<(), AuthError> {
    match keyring_entry(account)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.into()),
    }
}

/// The keychain can wait on an unlock prompt, which would freeze the window from the main thread.
async fn blocking<T: Send + 'static>(
    task: impl FnOnce() -> Result<T, AuthError> + Send + 'static,
) -> Result<T, AuthError> {
    tauri::async_runtime::spawn_blocking(task)
        .await
        .map_err(|e| AuthError::GitHub(e.to_string()))?
}

fn http() -> Result<reqwest::Client, AuthError> {
    Ok(reqwest::Client::builder()
        .user_agent("repo-radar-desktop")
        .connect_timeout(CONNECT_TIMEOUT)
        .timeout(REQUEST_TIMEOUT)
        .build()?)
}

fn github_error(body: &Value, fallback: &str) -> AuthError {
    let msg = body
        .get("error_description")
        .and_then(Value::as_str)
        .unwrap_or(fallback);
    AuthError::GitHub(msg.to_string())
}

/// Step 1 of the device flow: ask GitHub for a user code.
#[tauri::command]
pub async fn auth_device_start(client_id: String, scope: String) -> Result<DeviceCode, AuthError> {
    let body: Value = http()?
        .post(DEVICE_CODE_URL)
        .header("Accept", "application/json")
        .form(&[("client_id", client_id.as_str()), ("scope", scope.as_str())])
        .send()
        .await?
        .json()
        .await?;

    if let Some(err) = body.get("error").and_then(Value::as_str) {
        return Err(github_error(&body, err));
    }
    serde_json::from_value(body).map_err(|e| AuthError::GitHub(e.to_string()))
}

/// Step 2: poll once. The frontend drives the loop so it can cancel and
/// respect `interval` / `slow_down`.
#[tauri::command]
pub async fn auth_device_poll(client_id: String, device_code: String) -> Result<PollResult, AuthError> {
    let body: Value = http()?
        .post(ACCESS_TOKEN_URL)
        .header("Accept", "application/json")
        .form(&[
            ("client_id", client_id.as_str()),
            ("device_code", device_code.as_str()),
            ("grant_type", DEVICE_GRANT),
        ])
        .send()
        .await?
        .json()
        .await?;

    if let Some(token) = body.get("access_token").and_then(Value::as_str) {
        let token = token.to_owned();
        blocking(move || write_secret(KEYRING_ACCOUNT, &token)).await?;
        return Ok(PollResult::Success);
    }

    match body.get("error").and_then(Value::as_str) {
        Some("authorization_pending") => Ok(PollResult::Pending),
        Some("slow_down") => Ok(PollResult::SlowDown {
            interval: body.get("interval").and_then(Value::as_u64).unwrap_or(10),
        }),
        Some("expired_token") => Ok(PollResult::Expired),
        Some("access_denied") => Ok(PollResult::Denied),
        Some(other) => Err(github_error(&body, other)),
        None => Err(AuthError::GitHub("Respuesta inesperada de GitHub".into())),
    }
}

#[tauri::command]
pub async fn auth_get_token() -> Result<Option<String>, AuthError> {
    blocking(|| read_secret(KEYRING_ACCOUNT)).await
}

/// Store a personal access token pasted by the user.
#[tauri::command]
pub async fn auth_set_token(token: String) -> Result<(), AuthError> {
    blocking(move || write_secret(KEYRING_ACCOUNT, token.trim())).await
}

#[tauri::command]
pub async fn auth_logout() -> Result<(), AuthError> {
    blocking(|| delete_secret(KEYRING_ACCOUNT)).await
}

#[tauri::command]
pub async fn eve_get_token() -> Result<Option<String>, AuthError> {
    blocking(|| read_secret(KEYRING_EVE_ACCOUNT)).await
}

#[tauri::command]
pub async fn eve_set_token(token: String) -> Result<(), AuthError> {
    blocking(move || match token.trim() {
        "" => delete_secret(KEYRING_EVE_ACCOUNT),
        trimmed => write_secret(KEYRING_EVE_ACCOUNT, trimmed),
    })
    .await
}

#[tauri::command]
pub async fn eve_delete_token() -> Result<(), AuthError> {
    blocking(|| delete_secret(KEYRING_EVE_ACCOUNT)).await
}
