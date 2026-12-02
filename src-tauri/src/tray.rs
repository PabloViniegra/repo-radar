use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Manager, Wry};

const TRAY_ID: &str = "main";

// Linux ignores tray tooltips, so the most urgent item also lives in the menu.
struct TraySummary(MenuItem<Wry>);

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn setup(app: &App) -> tauri::Result<()> {
    let summary = MenuItem::with_id(app, "summary", "Sin datos todavía", true, None::<&str>)?;
    let show = MenuItem::with_id(app, "show", "Abrir Repo Radar", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&summary, &show, &quit])?;
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Repo Radar")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "summary" | "show" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    app.manage(TraySummary(summary));
    Ok(())
}

#[tauri::command]
pub fn tray_set_status(app: AppHandle, count: u32, tooltip: String, summary: String) -> Result<(), String> {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return Ok(());
    };
    let title = (count > 0).then(|| count.to_string());

    tray.set_title(title).map_err(|e| e.to_string())?;
    tray.set_tooltip(Some(tooltip)).map_err(|e| e.to_string())?;

    if let Some(item) = app.try_state::<TraySummary>() {
        item.0.set_text(summary).map_err(|e| e.to_string())?;
    }

    Ok(())
}
