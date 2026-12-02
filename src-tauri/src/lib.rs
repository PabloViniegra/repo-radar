mod auth;
mod eve_proxy;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            auth::auth_device_start,
            auth::auth_device_poll,
            auth::auth_get_token,
            auth::auth_set_token,
            auth::auth_logout,
            auth::eve_get_token,
            auth::eve_set_token,
            auth::eve_delete_token,
            eve_proxy::eve_proxy_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Repo Radar");
}
