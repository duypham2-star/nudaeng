//! What macOS and Windows do in different ways: a window that never takes over, the keyboard while you type an answer, and how long you have been still.
pub use os::*;

#[cfg(target_os = "macos")]
mod os {
    use objc2::{msg_send, runtime::{AnyClass, AnyObject, Bool, ClassBuilder, Sel}, sel};
    use std::sync::{OnceLock, atomic::{AtomicBool, Ordering::Relaxed}};
    use tauri::WebviewWindow;

    /// True while you type an answer. Only then the window may have the keyboard.
    static TYPING: AtomicBool = AtomicBool::new(false);
    unsafe extern "C-unwind" fn may_have_keys(_: *mut AnyObject, _: Sel) -> Bool { TYPING.load(Relaxed).into() }

    /// A click on a normal window brings its app to the front. This kind of panel leaves the app you work in alone, even while it has the keyboard. It also shows on every space and over full screen apps.
    pub fn as_panel(window: &WebviewWindow) -> tauri::Result<()> {
        const NONACTIVATING: usize = 1 << 7;
        const ALL_SPACES: usize = 1 | 1 << 4 | 1 << 6 | 1 << 8;
        static PANEL: OnceLock<&AnyClass> = OnceLock::new();
        let panel = PANEL.get_or_init(|| {
            // A panel without a title bar refuses the keyboard, unless it says otherwise.
            let mut class = ClassBuilder::new(c"PetPanel", AnyClass::get(c"NSPanel").expect("AppKit has NSPanel")).expect("the name is free");
            unsafe { class.add_method(sel!(canBecomeKeyWindow), may_have_keys as unsafe extern "C-unwind" fn(_, _) -> _) };
            class.register()
        });
        let window = window.ns_window()? as *mut AnyObject;
        unsafe {
            AnyObject::set_class(&*window, panel);
            let mask: usize = msg_send![window, styleMask];
            let _: () = msg_send![window, setStyleMask: mask | NONACTIVATING];
            let _: () = msg_send![window, setCollectionBehavior: ALL_SPACES];
            let _: () = msg_send![window, setHidesOnDeactivate: false];
            let _: () = msg_send![window, setLevel: 25isize];
        }
        Ok(())
    }

    pub fn keys(window: &WebviewWindow, on: bool) -> tauri::Result<()> {
        let window = window.ns_window()? as *mut AnyObject;
        TYPING.store(on, Relaxed);
        unsafe {
            if on { let _: () = msg_send![window, makeKeyWindow]; return Ok(()) }
            let has: bool = msg_send![window, isKeyWindow];
            // Only a window that goes away hands the keyboard back to the app in front.
            if has {
                let _: () = msg_send![window, orderOut: std::ptr::null::<AnyObject>()];
                let _: () = msg_send![window, orderFrontRegardless];
            }
        }
        Ok(())
    }

    /// macOS keeps the other app in front by itself.
    pub fn front(_: &WebviewWindow) -> tauri::Result<fn()> { Ok(|| {}) }

    #[link(name = "CoreGraphics", kind = "framework")]
    unsafe extern "C" { fn CGEventSourceSecondsSinceLastEventType(source: i32, event: u32) -> f64; }
    /// Seconds since you last touched the keyboard or the pointer. It does not see what you typed.
    pub fn idle() -> f64 { unsafe { CGEventSourceSecondsSinceLastEventType(0, u32::MAX) } }
}

#[cfg(windows)]
mod os {
    use std::sync::atomic::{AtomicIsize, Ordering::Relaxed};
    use tauri::WebviewWindow;
    use windows_sys::Win32::{System::SystemInformation::GetTickCount, UI::{Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO}, WindowsAndMessaging::{GetForegroundWindow, SetForegroundWindow}}};

    /// The last window in front that was not his. A click in the field can bring his own window to the front before `keys` is called.
    static BEFORE: AtomicIsize = AtomicIsize::new(0);
    /// Returns what has to be called again and again to know it.
    pub fn front(window: &WebviewWindow) -> tauri::Result<impl Fn() + use<>> {
        let mine = window.hwnd()?.0 as isize;
        Ok(move || { let now = unsafe { GetForegroundWindow() } as isize; if now != 0 && now != mine { BEFORE.store(now, Relaxed) } })
    }

    pub fn keys(window: &WebviewWindow, on: bool) -> tauri::Result<()> {
        if on {
            window.set_focusable(true)?;
            return window.set_focus()
        }
        let (before, mine) = (BEFORE.load(Relaxed), window.hwnd()?.0 as isize);
        // You may have gone on to another window already.
        if before != 0 && unsafe { GetForegroundWindow() } as isize == mine { unsafe { SetForegroundWindow(before as _) }; }
        window.set_focusable(false)
    }
    pub fn idle() -> f64 {
        let mut last = LASTINPUTINFO { cbSize: size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
        unsafe { if GetLastInputInfo(&mut last) == 0 { 0.0 } else { GetTickCount().wrapping_sub(last.dwTime) as f64 / 1000.0 } }
    }
}

#[cfg(not(any(target_os = "macos", windows)))]
mod os {
    pub fn keys(window: &tauri::WebviewWindow, on: bool) -> tauri::Result<()> { window.set_focusable(on)?; if on { window.set_focus() } else { Ok(()) } }
    pub fn front(_: &tauri::WebviewWindow) -> tauri::Result<fn()> { Ok(|| {}) }
    pub fn idle() -> f64 { 60.0 }
}
