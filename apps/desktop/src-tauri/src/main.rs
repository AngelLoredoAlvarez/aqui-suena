#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod tray;

use std::fmt::Display;

use tauri::Manager;

/// What a close request does once the tray has answered whether it wants to
/// keep running.
#[derive(Debug, PartialEq, Eq)]
enum CloseRequest {
    /// Let the window close and the process exit.
    Ignore,
    /// Hide the window and cancel the close.
    Prevent,
    /// The hide failed: cancel nothing and report the failure instead.
    Report(String),
}

/// Decides how the window close event behaves. The hide is only attempted when
/// the tray asks to keep running, and the close is cancelled only once the
/// window is really hidden: a failed hide that had already cancelled the close
/// would leave a window the user cannot dismiss, with the tray as the only way
/// out.
fn close_request<E: Display>(
    hides_on_close: bool,
    hide: impl FnOnce() -> Result<(), E>,
) -> CloseRequest {
    if !hides_on_close {
        return CloseRequest::Ignore;
    }

    match hide() {
        Ok(()) => CloseRequest::Prevent,
        Err(error) => CloseRequest::Report(format!(
            "failed to hide the window on close: {error}"
        )),
    }
}

fn main() -> tauri::Result<()> {
    tauri::Builder::default()
        .setup(|app| {
            tray::install(app.handle())?;
            Ok(())
        })
        // A window that closes while the tray asks to keep running is only
        // hidden: the webview stays alive and the radio keeps playing.
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                match close_request(tray::hides_on_close(), || window.hide()) {
                    CloseRequest::Ignore => {}
                    CloseRequest::Prevent => api.prevent_close(),
                    CloseRequest::Report(message) => tray::report(window.app_handle(), &message),
                }
            }
        })
        .run(tauri::generate_context!())
}

#[cfg(test)]
mod tests {
    use super::{close_request, CloseRequest};

    #[test]
    fn lets_the_window_close_when_the_tray_does_not_keep_running() {
        let hidden = std::cell::Cell::new(false);
        let action = close_request(false, || -> Result<(), &str> {
            hidden.set(true);
            Ok(())
        });

        assert_eq!(action, CloseRequest::Ignore);
        assert!(!hidden.get(), "the window must not be hidden on close");
    }

    #[test]
    fn hides_the_window_and_cancels_the_close() {
        let action = close_request(true, || -> Result<(), &str> { Ok(()) });

        assert_eq!(action, CloseRequest::Prevent);
    }

    #[test]
    fn reports_a_failed_hide_without_cancelling_the_close() {
        let action = close_request(true, || -> Result<(), &str> { Err("no display") });

        assert_eq!(
            action,
            CloseRequest::Report("failed to hide the window on close: no display".to_string())
        );
    }
}
