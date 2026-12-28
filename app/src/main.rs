//! The window, the pointer, the menu and Claude's sessions for the page in `host.mjs`. Everything he does and how he looks is in the page, so it is the same on every system.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod claude;

use serde::Deserialize;
use std::{sync::{atomic::{AtomicBool, Ordering::Relaxed}, Mutex}, thread, time::Duration};
use tauri::{
    menu::{CheckMenuItem, ContextMenu, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::TrayIconBuilder,
    utils::config::BackgroundThrottlingPolicy,
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, Monitor, PhysicalPosition, PhysicalSize, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry,
};

const MAC: bool = cfg!(target_os = "macos");

/// The part of a screen without the menu bar, the Dock or the taskbar: left, top, width, height.
/// macOS places windows in points, which are the same on every screen. Windows places them in pixels.
type Area = (f64, f64, f64, f64);
struct Place(Mutex<Area>);
/// True while the pointer is on him.
struct Grabbed(AtomicBool);

fn unit(scale: f64) -> f64 { if MAC { scale } else { 1.0 } }
fn area(monitor: &Monitor) -> Area {
    let (work, unit) = (monitor.work_area(), unit(monitor.scale_factor()));
    (work.position.x as f64 / unit, work.position.y as f64 / unit, work.size.width as f64 / unit, work.size.height as f64 / unit)
}
/// The library measures the pointer with the scale of the first screen.
fn pointer_unit(app: &AppHandle) -> f64 { app.primary_monitor().ok().flatten().map_or(1.0, |m| unit(m.scale_factor())) }
fn cursor(app: &AppHandle, unit: f64) -> Option<(f64, f64)> { app.cursor_position().ok().map(|p| (p.x / unit, p.y / unit)) }

/// Covers the work area of the screen under the pointer, or of the screen he is on.
fn cover(window: &WebviewWindow, here: bool) -> Option<()> {
    let app = window.app_handle();
    let place = app.state::<Place>();
    let old = *place.0.lock().unwrap();
    let (x, y) = if here { cursor(app, pointer_unit(app))? } else { (old.0 + old.2 / 2.0, old.1 + old.3 / 2.0) };
    let around = |m: &Monitor| { let (p, s, u) = (m.position(), m.size(), unit(m.scale_factor())); let (l, t) = (p.x as f64 / u, p.y as f64 / u); x >= l && x < l + s.width as f64 / u && y >= t && y < t + s.height as f64 / u };
    let monitor = window.available_monitors().ok()?.into_iter().find(around).or(window.primary_monitor().ok()?)?;
    let new = area(&monitor);
    // Windows changes the size of a window by itself when it comes to a screen with another scale.
    let fits = MAC || window.outer_size().is_ok_and(|s| (s.width as f64, s.height as f64) == (new.2, new.3));
    if new == old && fits { return Some(()) }
    *place.0.lock().unwrap() = new;
    if MAC {
        window.set_size(LogicalSize::new(new.2, new.3)).ok()?;
        window.set_position(LogicalPosition::new(new.0, new.1)).ok()
    } else {
        window.set_position(PhysicalPosition::new(new.0, new.1)).ok()?;
        window.set_size(PhysicalSize::new(new.2, new.3)).ok()
    }
}

/// One line of the menu. Without a title it is a separator, with items it is a submenu.
#[derive(Deserialize)]
struct Line { id: Option<String>, title: Option<String>, on: Option<bool>, items: Option<Vec<Line>> }

fn item(app: &AppHandle, line: &Line) -> tauri::Result<Box<dyn IsMenuItem<Wry>>> {
    let (id, title) = (line.id.as_deref().unwrap_or_default(), line.title.as_deref().unwrap_or_default());
    Ok(match (&line.items, line.on) {
        (Some(items), _) => { let menu = Submenu::new(app, title, true)?; for l in items { menu.append(item(app, l)?.as_ref())? } Box::new(menu) }
        _ if line.title.is_none() => Box::new(PredefinedMenuItem::separator(app)?),
        (_, Some(on)) => Box::new(CheckMenuItem::with_id(app, id, title, true, on, None::<&str>)?),
        _ => Box::new(MenuItem::with_id(app, id, title, true, None::<&str>)?),
    })
}
fn menu(app: &AppHandle, lines: &[Line]) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::new(app)?;
    for line in lines { menu.append(item(app, line)?.as_ref())? }
    Ok(menu)
}

/// While the pointer is on him, clicks go to him. Otherwise they go to the window behind.
#[tauri::command]
fn grab(window: WebviewWindow, state: State<Grabbed>, on: bool) -> tauri::Result<()> { state.0.store(on, Relaxed); window.set_ignore_cursor_events(!on) }
#[tauri::command]
fn fit(window: WebviewWindow, here: bool) { cover(&window, here); }
#[tauri::command]
fn popup(app: AppHandle, window: WebviewWindow, items: Vec<Line>) -> tauri::Result<()> { menu(&app, &items)?.popup(window.as_ref().window()) }
#[tauri::command]
fn tray(app: AppHandle, items: Vec<Line>) -> tauri::Result<()> { app.tray_by_id("tray").map_or(Ok(()), |t| t.set_menu(Some(menu(&app, &items)?))) }
#[tauri::command]
fn ready(window: WebviewWindow) -> tauri::Result<()> { window.show() }

/// A click on a normal window brings its app to the front. This kind of panel leaves the app you work in alone. It also shows on every space and over full screen apps.
#[cfg(target_os = "macos")]
fn as_panel(window: &WebviewWindow) -> tauri::Result<()> {
    use objc2::{msg_send, runtime::{AnyClass, AnyObject}};
    const NONACTIVATING: usize = 1 << 7;
    const ALL_SPACES: usize = 1 | 1 << 4 | 1 << 6 | 1 << 8;
    let window = window.ns_window()? as *mut AnyObject;
    unsafe {
        AnyObject::set_class(&*window, AnyClass::get(c"NSPanel").expect("AppKit has NSPanel"));
        let mask: usize = msg_send![window, styleMask];
        let _: () = msg_send![window, setStyleMask: mask | NONACTIVATING];
        let _: () = msg_send![window, setCollectionBehavior: ALL_SPACES];
        let _: () = msg_send![window, setHidesOnDeactivate: false];
        let _: () = msg_send![window, setLevel: 25isize];
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|_, _, _| {}))
        .manage(Place(Mutex::new((0.0, 0.0, 0.0, 0.0)))).manage(Grabbed(AtomicBool::new(false)))
        .invoke_handler(tauri::generate_handler![grab, fit, popup, tray, ready])
        .on_menu_event(|app, event| match event.id().as_ref() { "quit" => app.exit(0), id => { let _ = app.emit("menu", id); } })
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let name = app.config().product_name.clone().unwrap_or_default();
            let icon = app.default_window_icon().cloned().expect("tools/app.mjs makes the icon");
            TrayIconBuilder::with_id("tray").icon(icon).tooltip(&name).show_menu_on_left_click(true).build(app)?;
            let window = WebviewWindowBuilder::new(app, "pet", WebviewUrl::default()).title(&name).visible(false).transparent(true).decorations(false).shadow(false).resizable(false)
                .always_on_top(true).visible_on_all_workspaces(true).skip_taskbar(true).focused(false).focusable(false).accept_first_mouse(true).background_throttling(BackgroundThrottlingPolicy::Disabled).build()?;
            window.set_ignore_cursor_events(true)?;
            #[cfg(target_os = "macos")]
            as_panel(&window)?;
            cover(&window, true);

            let watched = window.clone();
            thread::spawn(move || {
                let (mut last, mut unit, mut still) = ((0.0, 0.0), 1.0, 0u32);
                for turn in 0u32.. {
                    // A pointer that rests is looked at less often.
                    thread::sleep(Duration::from_millis(match (watched.state::<Grabbed>().0.load(Relaxed), still) { (true, _) => 16, (_, 0..30) => 33, _ => 80 }));
                    // Screens come and go, and the taskbar can move.
                    if turn % 60 == 0 { cover(&watched, false); unit = pointer_unit(watched.app_handle()); }
                    let Some(at) = cursor(watched.app_handle(), unit) else { continue };
                    if at == last { still = still.saturating_add(1); continue }
                    (last, still) = (at, 0);
                    let place = *watched.state::<Place>().0.lock().unwrap();
                    let scale = if MAC { 1.0 } else { watched.scale_factor().unwrap_or(1.0) };
                    let _ = watched.emit("pointer", ((at.0 - place.0) / scale, (at.1 - place.1) / scale));
                }
            });
            let mut claude = claude::Claude::new(app.path().home_dir()?);
            thread::spawn(move || loop { let _ = window.emit("claude", claude.sessions()); thread::sleep(Duration::from_secs(1)); });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("The pet could not start");
}
