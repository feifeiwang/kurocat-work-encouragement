use serde::{Deserialize, Deserializer, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

fn default_cat_breed() -> String {
    "black".to_string()
}

fn default_mcp_enabled() -> bool {
    true
}

fn default_privacy_password_guard() -> bool {
    true
}

fn default_mcp_port() -> u16 {
    27420
}

fn default_obs_enabled() -> bool {
    false
}

fn default_obs_port() -> u16 {
    27421
}

fn default_obs_hide_pet() -> bool {
    false
}

pub fn default_opacity() -> f64 {
    1.0
}

pub fn normalize_opacity(raw: f64) -> f64 {
    if !raw.is_finite() {
        return default_opacity();
    }
    let normalized = if raw >= 10.0 && raw <= 100.0 {
        raw / 100.0
    } else {
        raw
    };
    normalized.clamp(0.20, 1.0)
}

fn default_live_chroma_color() -> String {
    "blue".to_string()
}

pub fn normalize_live_chroma_color(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "green" => "green".to_string(),
        "magenta" => "magenta".to_string(),
        _ => "blue".to_string(),
    }
}

pub fn default_render_mode() -> String {
    "3d".to_string()
}

pub fn normalize_render_mode(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "2d" => "2d".to_string(),
        _ => "3d".to_string(),
    }
}

pub fn default_collar_color() -> String {
    "none".to_string()
}

pub fn normalize_collar_color(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "red" => "red".to_string(),
        "blue" => "blue".to_string(),
        "pink" => "pink".to_string(),
        "green" => "green".to_string(),
        _ => "none".to_string(),
    }
}

pub fn default_headphone_mode() -> String {
    "off".to_string()
}

pub fn normalize_headphone_mode(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "auto" => "auto".to_string(),
        "on" => "on".to_string(),
        _ => "off".to_string(),
    }
}

pub fn default_fps_cap() -> u16 {
    0
}

pub fn normalize_fps_cap(raw: u16) -> u16 {
    match raw {
        30 => 30,
        60 => 60,
        _ => 0,
    }
}

pub fn default_language() -> String {
    "auto".to_string()
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct WorkIncomeSettings {
    pub enabled: bool,
    pub monthly_salary: f64,
    pub monthly_work_days: u32,
    pub morning_start_time: String,
    pub morning_end_time: String,
    pub afternoon_start_time: String,
    pub afternoon_end_time: String,
    pub evening_start_time: String,
    pub evening_end_time: String,
}

impl Default for WorkIncomeSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            monthly_salary: 10_000.0,
            monthly_work_days: 22,
            morning_start_time: "09:00".to_string(),
            morning_end_time: "12:00".to_string(),
            afternoon_start_time: "13:00".to_string(),
            afternoon_end_time: "18:00".to_string(),
            evening_start_time: String::new(),
            evening_end_time: String::new(),
        }
    }
}

fn deserialize_work_income<'de, D>(deserializer: D) -> Result<WorkIncomeSettings, D::Error>
where
    D: Deserializer<'de>,
{
    let value = serde_json::Value::deserialize(deserializer)?;
    let mut settings: WorkIncomeSettings = serde_json::from_value(value.clone()).unwrap_or_default();
    // Versions before the morning/afternoon/evening split stored one shift window; carry it over
    // instead of letting the whole schedule collapse onto the built-in eight-hour default.
    if !has_period_field_input(&value) {
        if let Some((morning, afternoon, evening)) = legacy_work_income(&value) {
            settings.morning_start_time = morning.0;
            settings.morning_end_time = morning.1;
            settings.afternoon_start_time = afternoon.0;
            settings.afternoon_end_time = afternoon.1;
            settings.evening_start_time = evening.0;
            settings.evening_end_time = evening.1;
        }
    }
    Ok(settings)
}

/// True when the JSON already uses the morning/afternoon/evening layout, in which case it wins.
fn has_period_field_input(value: &serde_json::Value) -> bool {
    [
        "morningStartTime",
        "morningEndTime",
        "afternoonStartTime",
        "afternoonEndTime",
        "eveningStartTime",
        "eveningEndTime",
    ]
    .iter()
    .any(|key| value.get(*key).is_some())
}

fn clock_text(clock: (u32, u32)) -> String {
    format!("{:02}:{:02}", clock.0, clock.1)
}

/// Rewrites the pre-split single shift into period windows: the paid length comes from the old
/// dailyWorkHours when it is shorter than the window, and a window straddling noon becomes an
/// morning plus afternoon pair so the total stays exactly what the user configured.
fn legacy_work_income(
    value: &serde_json::Value,
) -> Option<((String, String), (String, String), (String, String))> {
    let start = parse_work_time(value.get("workStartTime")?.as_str()?)?;
    let end = parse_work_time(value.get("workEndTime")?.as_str()?)?;
    let start_minutes = start.0 * 60 + start.1;
    let raw_end_minutes = end.0 * 60 + end.1;
    let overnight = raw_end_minutes <= start_minutes;
    let mut end_minutes = if overnight { raw_end_minutes + 24 * 60 } else { raw_end_minutes };
    if let Some(hours) = value.get("dailyWorkHours").and_then(|entry| entry.as_f64()) {
        if hours.is_finite() && hours > 0.0 {
            let capped = start_minutes + (hours * 60.0).round() as u32;
            if capped < end_minutes {
                end_minutes = capped;
            }
        }
    }
    if end_minutes <= start_minutes {
        return None;
    }
    let end_text = format!("{:02}:{:02}", (end_minutes / 60) % 24, end_minutes % 60);
    let start_text = clock_text(start);
    let none = || (String::new(), String::new());
    if overnight || start_minutes >= 18 * 60 {
        Some((none(), none(), (start_text, end_text)))
    } else if start_minutes >= 12 * 60 {
        Some((none(), (start_text, end_text), none()))
    } else if end_minutes > 12 * 60 {
        Some((
            (start_text, "12:00".to_string()),
            ("12:00".to_string(), end_text),
            none(),
        ))
    } else {
        Some(((start_text, end_text), none(), none()))
    }
}

fn parse_work_time(raw: &str) -> Option<(u32, u32)> {
    let bytes = raw.as_bytes();
    if bytes.len() != 5 || bytes[2] != b':' {
        return None;
    }
    let hours = raw.get(0..2)?.parse::<u32>().ok()?;
    let minutes = raw.get(3..5)?.parse::<u32>().ok()?;
    if hours <= 23 && minutes <= 59 && bytes[..2].iter().all(u8::is_ascii_digit) && bytes[3..].iter().all(u8::is_ascii_digit) {
        Some((hours, minutes))
    } else {
        None
    }
}

fn normalize_work_period(
    start: &mut String,
    end: &mut String,
    fallback_start: &str,
    fallback_end: &str,
    allow_overnight: bool,
) {
    if start.is_empty() && end.is_empty() {
        return;
    }
    let valid = match (parse_work_time(start), parse_work_time(end)) {
        (Some((sh, sm)), Some((eh, em))) => {
            let start_minutes = sh * 60 + sm;
            let end_minutes = eh * 60 + em;
            start_minutes != end_minutes && (allow_overnight || end_minutes > start_minutes)
        }
        _ => false,
    };
    if !valid {
        *start = fallback_start.to_string();
        *end = fallback_end.to_string();
    }
}

pub fn normalize_work_income(mut value: WorkIncomeSettings) -> WorkIncomeSettings {
    let fallback = WorkIncomeSettings::default();
    if !value.monthly_salary.is_finite() || !(0.0..=1_000_000_000.0).contains(&value.monthly_salary) {
        value.monthly_salary = fallback.monthly_salary;
    }
    if !(1..=31).contains(&value.monthly_work_days) {
        value.monthly_work_days = fallback.monthly_work_days;
    }
    normalize_work_period(
        &mut value.morning_start_time,
        &mut value.morning_end_time,
        &fallback.morning_start_time,
        &fallback.morning_end_time,
        false,
    );
    normalize_work_period(
        &mut value.afternoon_start_time,
        &mut value.afternoon_end_time,
        &fallback.afternoon_start_time,
        &fallback.afternoon_end_time,
        false,
    );
    normalize_work_period(
        &mut value.evening_start_time,
        &mut value.evening_end_time,
        &fallback.evening_start_time,
        &fallback.evening_end_time,
        true,
    );

    let periods = [
        (&value.morning_start_time, &value.morning_end_time),
        (&value.afternoon_start_time, &value.afternoon_end_time),
        (&value.evening_start_time, &value.evening_end_time),
    ];
    let mut previous_end = 0;
    let mut active_periods = 0;
    let mut schedule_valid = true;
    for (start, end) in periods {
        if start.is_empty() && end.is_empty() {
            continue;
        }
        let (Some((sh, sm)), Some((eh, em))) = (parse_work_time(start), parse_work_time(end)) else {
            schedule_valid = false;
            break;
        };
        let start_minutes = sh * 60 + sm;
        let end_minutes = eh * 60 + em;
        let extended_end = if end_minutes > start_minutes {
            end_minutes
        } else {
            end_minutes + 24 * 60
        };
        if start_minutes < previous_end {
            schedule_valid = false;
            break;
        }
        previous_end = extended_end;
        active_periods += 1;
    }
    if !schedule_valid || active_periods == 0 {
        value.morning_start_time = fallback.morning_start_time;
        value.morning_end_time = fallback.morning_end_time;
        value.afternoon_start_time = fallback.afternoon_start_time;
        value.afternoon_end_time = fallback.afternoon_end_time;
        value.evening_start_time = fallback.evening_start_time;
        value.evening_end_time = fallback.evening_end_time;
    }
    value
}

pub fn normalize_language(raw: &str) -> String {
    crate::i18n::normalize_language_setting(raw)
}

pub fn default_keyboard_layout() -> String {
    if cfg!(feature = "layout-108") {
        "108".to_string()
    } else {
        "65".to_string()
    }
}

pub fn normalize_keyboard_layout(raw: &str) -> String {
    if raw.trim() == "108" {
        "108".to_string()
    } else {
        "65".to_string()
    }
}

pub fn default_keyboard_orientation() -> String {
    "cat".to_string()
}

pub fn normalize_keyboard_orientation(raw: &str) -> String {
    if raw.trim() == "viewer" {
        "viewer".to_string()
    } else {
        "cat".to_string()
    }
}

pub fn default_tail_key_mode() -> String {
    "smart".to_string()
}

pub fn normalize_tail_key_mode(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "custom" => "custom".to_string(),
        "edge" => "edge".to_string(),
        "off" => "off".to_string(),
        _ => "smart".to_string(),
    }
}

pub fn default_tail_key_ids() -> Vec<String> {
    vec![
        "enter".to_string(),
        "space".to_string(),
        "bs".to_string(),
        "esc".to_string(),
    ]
}

pub fn normalize_tail_key_ids(raw: &[String]) -> Vec<String> {
    let mut out = Vec::with_capacity(raw.len().min(120));
    for item in raw {
        let clean: String = item
            .trim()
            .to_ascii_lowercase()
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '_')
            .take(24)
            .collect();
        if !clean.is_empty() && !out.contains(&clean) {
            out.push(clean);
            if out.len() >= 120 {
                break;
            }
        }
    }
    out
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub x: Option<i32>,
    pub y: Option<i32>,
    #[cfg(target_os = "macos")]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub display_id: Option<String>,
    #[cfg(windows)]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub windows_display_id: Option<String>,
    pub scale: f64,
    #[serde(default = "default_opacity")]
    pub opacity: f64,
    pub always_on_top: bool,
    pub click_through_locked: bool,
    pub show_key_bubbles: bool,
    pub sound_enabled: bool,
    #[serde(default)]
    pub typing_sound_enabled: bool,
    pub autostart: bool,
    #[serde(default = "default_cat_breed")]
    pub cat_breed: String,
    #[serde(default = "default_mcp_enabled")]
    pub mcp_enabled: bool,
    #[serde(default = "default_mcp_port")]
    pub mcp_port: u16,
    #[serde(default = "default_keyboard_layout")]
    pub keyboard_layout: String,
    #[serde(default = "default_keyboard_orientation")]
    pub keyboard_orientation: String,
    #[serde(default = "default_privacy_password_guard")]
    pub privacy_password_guard: bool,
    #[serde(default = "default_tail_key_mode")]
    pub tail_key_mode: String,
    #[serde(default = "default_tail_key_ids")]
    pub tail_key_ids: Vec<String>,
    #[serde(default = "default_obs_enabled")]
    pub obs_enabled: bool,
    #[serde(default = "default_obs_port")]
    pub obs_port: u16,
    #[serde(default = "default_obs_hide_pet")]
    pub obs_hide_pet: bool,
    #[serde(default)]
    pub live_capture_enabled: bool,
    #[serde(default = "default_live_chroma_color")]
    pub live_chroma_color: String,
    #[serde(default)]
    pub live_hide_pet: bool,
    #[serde(default = "default_render_mode")]
    pub render_mode: String,
    #[serde(default = "default_collar_color")]
    pub collar_color: String,
    #[serde(default = "default_headphone_mode")]
    pub headphone_mode: String,
    #[serde(default = "default_fps_cap")]
    pub fps_cap: u16,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default, deserialize_with = "deserialize_work_income")]
    pub work_income: WorkIncomeSettings,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            x: None,
            y: None,
            #[cfg(target_os = "macos")]
            display_id: None,
            #[cfg(windows)]
            windows_display_id: None,
            scale: 1.0,
            opacity: default_opacity(),
            always_on_top: true,
            click_through_locked: false,
            show_key_bubbles: true,
            sound_enabled: true,
            typing_sound_enabled: false,
            autostart: false,
            cat_breed: default_cat_breed(),
            mcp_enabled: default_mcp_enabled(),
            mcp_port: default_mcp_port(),
            keyboard_layout: default_keyboard_layout(),
            keyboard_orientation: default_keyboard_orientation(),
            privacy_password_guard: default_privacy_password_guard(),
            tail_key_mode: default_tail_key_mode(),
            tail_key_ids: default_tail_key_ids(),
            obs_enabled: default_obs_enabled(),
            obs_port: default_obs_port(),
            obs_hide_pet: default_obs_hide_pet(),
            live_capture_enabled: false,
            live_chroma_color: default_live_chroma_color(),
            live_hide_pet: false,
            render_mode: default_render_mode(),
            collar_color: default_collar_color(),
            headphone_mode: default_headphone_mode(),
            fps_cap: default_fps_cap(),
            language: default_language(),
            work_income: WorkIncomeSettings::default(),
        }
    }
}

pub fn app_data_dir() -> PathBuf {
    #[cfg(windows)]
    {
        let base = std::env::var("APPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));
        base.join("kurocat-work")
    }
    #[cfg(target_os = "macos")]
    {
        let home = std::env::var("HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));
        home.join("Library")
            .join("Application Support")
            .join("kurocat-work")
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        let home = std::env::var("HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));
        home.join(".config").join("kurocat-work")
    }
}

pub fn config_path() -> PathBuf {
    app_data_dir().join("settings.json")
}

pub fn load_settings() -> AppSettings {
    let path = config_path();
    if let Ok(content) = fs::read_to_string(&path) {
        if let Ok(mut parsed) = serde_json::from_str::<AppSettings>(&content) {
            parsed.scale = parsed.scale.clamp(0.20, 1.50);
            parsed.opacity = normalize_opacity(parsed.opacity);
            parsed.tail_key_mode = normalize_tail_key_mode(&parsed.tail_key_mode);
            parsed.tail_key_ids = normalize_tail_key_ids(&parsed.tail_key_ids);
            parsed.render_mode = normalize_render_mode(&parsed.render_mode);
            parsed.live_chroma_color = normalize_live_chroma_color(&parsed.live_chroma_color);
            parsed.collar_color = normalize_collar_color(&parsed.collar_color);
            parsed.headphone_mode = normalize_headphone_mode(&parsed.headphone_mode);
            parsed.fps_cap = normalize_fps_cap(parsed.fps_cap);
            parsed.language = normalize_language(&parsed.language);
            parsed.work_income = normalize_work_income(parsed.work_income);
            return parsed;
        }
    }
    AppSettings::default()
}

pub fn save_settings(settings: &AppSettings) {
    let _ = try_save_settings(settings);
}

pub fn try_save_settings(settings: &AppSettings) -> std::io::Result<()> {
    static NEXT_WRITE: AtomicUsize = AtomicUsize::new(0);
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let json = serde_json::to_string_pretty(settings).map_err(std::io::Error::other)?;
    let write_id = NEXT_WRITE.fetch_add(1, Ordering::Relaxed);
    let temporary_path = path.with_extension(format!("json.{}.{write_id}.tmp", std::process::id()));
    let result = fs::write(&temporary_path, json).and_then(|()| fs::rename(&temporary_path, path));
    if result.is_err() {
        let _ = fs::remove_file(temporary_path);
    }
    result
}

#[cfg(windows)]
pub fn set_windows_autostart(enabled: bool) -> Result<(), String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
        KEY_SET_VALUE, REG_SZ,
    };

    fn to_wide(s: &str) -> Vec<u16> {
        OsStr::new(s)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect()
    }

    let subkey = to_wide("Software\\Microsoft\\Windows\\CurrentVersion\\Run");
    let value_name = to_wide("KuroCat");
    let legacy_value_name = to_wide("KuroCatPet");

    unsafe {
        let mut hkey: HKEY = std::ptr::null_mut();
        let status = RegOpenKeyExW(
            HKEY_CURRENT_USER,
            subkey.as_ptr(),
            0,
            KEY_SET_VALUE,
            &mut hkey,
        );
        if status != 0 {
            return Err(format!("RegOpenKeyExW failed with code {}", status));
        }

        // Clean up legacy autostart key so users upgrading from <=v4.2 never run two copies
        let _ = RegDeleteValueW(hkey, legacy_value_name.as_ptr());

        let result = if enabled {
            let exe = std::env::current_exe()
                .map_err(|e| e.to_string())?
                .to_string_lossy()
                .to_string();
            let quoted = format!("\"{}\"", exe);
            let data = to_wide(&quoted);
            let byte_len = (data.len() * std::mem::size_of::<u16>()) as u32;
            let st = RegSetValueExW(
                hkey,
                value_name.as_ptr(),
                0,
                REG_SZ,
                data.as_ptr() as *const u8,
                byte_len,
            );
            if st == 0 {
                Ok(())
            } else {
                Err(format!("RegSetValueExW failed with code {}", st))
            }
        } else {
            let _ = RegDeleteValueW(hkey, value_name.as_ptr());
            Ok(())
        };

        RegCloseKey(hkey);
        result
    }
}

#[cfg(target_os = "macos")]
pub fn set_windows_autostart(enabled: bool) -> Result<(), String> {
    let home = std::env::var("HOME").map_err(|e| e.to_string())?;
    let agents_dir = PathBuf::from(home).join("Library").join("LaunchAgents");
    let plist_path = agents_dir.join("com.kurocat.pet.plist");

    if enabled {
        fs::create_dir_all(&agents_dir).map_err(|e| e.to_string())?;
        let exe = std::env::current_exe()
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .to_string();
        let plist = format!(
            r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.kurocat.pet</string>
    <key>ProgramArguments</key>
    <array>
        <string>{}</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
"#,
            exe
        );
        fs::write(plist_path, plist).map_err(|e| e.to_string())
    } else {
        if plist_path.exists() {
            let _ = fs::remove_file(plist_path);
        }
        Ok(())
    }
}

#[cfg(all(not(windows), not(target_os = "macos")))]
pub fn set_windows_autostart(enabled: bool) -> Result<(), String> {
    let config_root = std::env::var("XDG_CONFIG_HOME")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            let home = std::env::var("HOME").unwrap_or_else(|_| ".".to_string());
            PathBuf::from(home).join(".config")
        });
    let autostart_dir = config_root.join("autostart");
    let desktop_path = autostart_dir.join("kurocat.desktop");

    if enabled {
        fs::create_dir_all(&autostart_dir).map_err(|e| e.to_string())?;
        let exe = std::env::current_exe()
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .to_string();
        let entry = format!(
            "[Desktop Entry]\n\
             Type=Application\n\
             Name=KuroCat\n\
             Comment=Minimalist desktop cat typing & mouse companion\n\
             Exec=\"{exe}\"\n\
             Icon=KuroCat\n\
             Terminal=false\n\
             X-GNOME-Autostart-enabled=true\n",
            exe = exe.replace('"', "\\\"")
        );
        fs::write(desktop_path, entry).map_err(|e| e.to_string())
    } else {
        if desktop_path.exists() {
            let _ = fs::remove_file(desktop_path);
        }
        Ok(())
    }
}

#[cfg(windows)]
pub fn create_desktop_shortcut() -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    use std::process::Command;

    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_str = exe_path.to_string_lossy().replace('\'', "''");
    let work_dir = exe_path
        .parent()
        .map(|p| p.to_string_lossy().replace('\'', "''"))
        .unwrap_or_default();

    let script = format!(
        "$desktop = [Environment]::GetFolderPath('Desktop'); \
         $lnk = Join-Path $desktop 'KuroCat.lnk'; \
         $ws = New-Object -ComObject WScript.Shell; \
         $s = $ws.CreateShortcut($lnk); \
         $s.TargetPath = '{exe}'; \
         $s.WorkingDirectory = '{wd}'; \
         $s.IconLocation = '{exe},0'; \
         $s.Description = 'KuroCat Desktop Companion'; \
         $s.Save(); \
         Write-Output $lnk",
        exe = exe_str,
        wd = work_dir,
    );

    let output = Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| format!("Failed to invoke PowerShell: {}", e))?;

    if output.status.success() {
        let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
        Ok(path)
    } else {
        let err = String::from_utf8_lossy(&output.stderr).trim().to_string();
        Err(if err.is_empty() {
            "Failed to create desktop shortcut".to_string()
        } else {
            err
        })
    }
}

#[cfg(not(windows))]
pub fn create_desktop_shortcut() -> Result<String, String> {
    Ok("Desktop shortcut is managed via Applications on this OS".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tail_key_mode_normalizes_safely() {
        assert_eq!(normalize_tail_key_mode("smart"), "smart");
        assert_eq!(normalize_tail_key_mode(" CUSTOM "), "custom");
        assert_eq!(normalize_tail_key_mode("edge"), "edge");
        assert_eq!(normalize_tail_key_mode("OFF"), "off");
        assert_eq!(normalize_tail_key_mode("invalid"), "smart");
    }

    #[test]
    fn tail_key_ids_dedupes_and_sanitizes() {
        let raw = vec![
            "Enter".to_string(),
            " enter ".to_string(),
            "NP_0".to_string(),
            "bad-key!$".to_string(),
            "".to_string(),
        ];
        assert_eq!(
            normalize_tail_key_ids(&raw),
            vec!["enter".to_string(), "np_0".to_string(), "badkey".to_string()]
        );
    }

    #[test]
    fn legacy_settings_json_deserializes_with_tail_defaults() {
        let legacy = r#"{
            "x": null,
            "y": null,
            "scale": 1.0,
            "alwaysOnTop": true,
            "clickThroughLocked": false,
            "showKeyBubbles": true,
            "soundEnabled": true,
            "autostart": false
        }"#;
        let parsed: AppSettings = serde_json::from_str(legacy).expect("legacy json should parse");
        assert_eq!(parsed.tail_key_mode, "smart");
        assert_eq!(parsed.tail_key_ids, default_tail_key_ids());
        assert!(!parsed.typing_sound_enabled);
    }

    #[test]
    fn work_income_partial_and_malformed_values_preserve_other_settings() {
        let base = r#"{
            "x": 10,
            "y": 20,
            "scale": 0.75,
            "alwaysOnTop": true,
            "clickThroughLocked": false,
            "showKeyBubbles": true,
            "soundEnabled": true,
            "autostart": false,
            "workIncome": {"monthlySalary": 12345.67}
        }"#;
        let parsed: AppSettings = serde_json::from_str(base).expect("partial income settings should parse");
        assert_eq!(parsed.scale, 0.75);
        assert_eq!(parsed.work_income.monthly_salary, 12345.67);
        assert_eq!(parsed.work_income.monthly_work_days, 22);
        assert_eq!(parsed.work_income, WorkIncomeSettings {
            monthly_salary: 12345.67,
            ..WorkIncomeSettings::default()
        });

        let malformed = base.replace(
            r#""workIncome": {"monthlySalary": 12345.67}"#,
            r#""workIncome": {"monthlySalary": "invalid", "monthlyWorkDays": "bad"}"#,
        );
        let parsed: AppSettings = serde_json::from_str(&malformed).expect("malformed income settings should fall back");
        assert_eq!(parsed.scale, 0.75);
        assert_eq!(parsed.work_income, WorkIncomeSettings::default());
    }

    #[test]
    fn work_income_three_periods_normalize_and_allow_overnight_evening() {
        let mut settings = WorkIncomeSettings::default();
        settings.evening_start_time = "22:00".to_string();
        settings.evening_end_time = "06:00".to_string();
        let normalized = normalize_work_income(settings.clone());
        assert_eq!(normalized, settings);

        let mut overlapping = settings;
        overlapping.afternoon_start_time = "20:00".to_string();
        overlapping.afternoon_end_time = "23:00".to_string();
        assert_eq!(normalize_work_income(overlapping), WorkIncomeSettings::default());
    }

    fn parse_income_blob(work_income: &str) -> WorkIncomeSettings {
        let raw = format!(
            r#"{{
                "x": null,
                "y": null,
                "scale": 1.0,
                "alwaysOnTop": true,
                "clickThroughLocked": false,
                "showKeyBubbles": true,
                "soundEnabled": true,
                "autostart": false,
                "workIncome": {work_income}
            }}"#
        );
        serde_json::from_str::<AppSettings>(&raw)
            .expect("settings with the given income blob should parse")
            .work_income
    }

    #[test]
    fn legacy_single_shift_income_fields_migrate_into_work_periods() {
        let parsed = parse_income_blob(
            r#"{"monthlySalary":8800,"monthlyWorkDays":23,"dailyWorkHours":8,"workStartTime":"09:00","workEndTime":"17:00"}"#,
        );
        assert_eq!(parsed.monthly_salary, 8800.0);
        assert_eq!(parsed.monthly_work_days, 23);
        assert_eq!(parsed.morning_start_time, "09:00");
        assert_eq!(parsed.morning_end_time, "12:00");
        assert_eq!(parsed.afternoon_start_time, "12:00");
        assert_eq!(parsed.afternoon_end_time, "17:00");
        assert!(parsed.evening_start_time.is_empty());

        // A late shift stays in the evening slot, and an over-long window is trimmed to the legacy
        // paid hours rather than paying for the whole span.
        let evening = parse_income_blob(r#"{"dailyWorkHours":3,"workStartTime":"19:00","workEndTime":"22:00"}"#);
        assert_eq!(evening.evening_start_time, "19:00");
        assert_eq!(evening.evening_end_time, "22:00");
        assert!(evening.morning_start_time.is_empty());

        let trimmed = parse_income_blob(r#"{"dailyWorkHours":8,"workStartTime":"09:00","workEndTime":"21:00"}"#);
        assert_eq!(trimmed.morning_start_time, "09:00");
        assert_eq!(trimmed.afternoon_end_time, "17:00");

        // Explicit split fields always win over the legacy pair.
        let explicit = parse_income_blob(
            r#"{"workStartTime":"09:00","workEndTime":"17:00","morningStartTime":"08:00","morningEndTime":"11:30","afternoonStartTime":"","afternoonEndTime":"","eveningStartTime":"","eveningEndTime":""}"#,
        );
        assert_eq!(explicit.morning_start_time, "08:00");
        assert_eq!(explicit.morning_end_time, "11:30");
        assert!(explicit.afternoon_start_time.is_empty());

        // A legacy window that cannot yield any duration simply uses the defaults.
        assert_eq!(parse_income_blob(r#"{"workStartTime":"","workEndTime":""}"#), WorkIncomeSettings::default());
    }

    #[test]
    fn typing_sound_enabled_round_trips_camel_case() {
        let raw = r#"{
            "x": null,
            "y": null,
            "scale": 1.0,
            "alwaysOnTop": true,
            "clickThroughLocked": false,
            "showKeyBubbles": true,
            "soundEnabled": true,
            "typingSoundEnabled": true,
            "autostart": false
        }"#;
        let parsed: AppSettings = serde_json::from_str(raw).expect("settings with typingSoundEnabled should parse");
        assert!(parsed.typing_sound_enabled);

        let serialized = serde_json::to_value(&parsed).expect("settings should serialize");
        assert_eq!(serialized.get("typingSoundEnabled").and_then(|v| v.as_bool()), Some(true));

        let round_tripped: AppSettings = serde_json::from_value(serialized).expect("round-trip should parse");
        assert!(round_tripped.typing_sound_enabled);
    }

    #[test]
    fn live_capture_defaults_normalize_and_round_trip() {
        // Legacy JSON missing liveCapture* fields deserializes with safe defaults
        let legacy = r#"{
            "x": null,
            "y": null,
            "scale": 1.0,
            "alwaysOnTop": true,
            "clickThroughLocked": false,
            "showKeyBubbles": true,
            "soundEnabled": true,
            "autostart": false
        }"#;
        let parsed: AppSettings = serde_json::from_str(legacy).expect("legacy json should parse");
        assert!(!parsed.live_capture_enabled);
        assert_eq!(parsed.live_chroma_color, "blue");
        assert!(!parsed.live_hide_pet);

        // Normalization accepts blue / green / magenta case-insensitively and defaults to blue
        assert_eq!(normalize_live_chroma_color("blue"), "blue");
        assert_eq!(normalize_live_chroma_color(" GREEN "), "green");
        assert_eq!(normalize_live_chroma_color("MaGeNtA"), "magenta");
        assert_eq!(normalize_live_chroma_color("red"), "blue");
        assert_eq!(normalize_live_chroma_color(""), "blue");

        // CamelCase round-trip
        let mut s = AppSettings::default();
        s.live_capture_enabled = true;
        s.live_chroma_color = normalize_live_chroma_color("MAGENTA");
        s.live_hide_pet = true;

        let serialized = serde_json::to_value(&s).expect("settings should serialize");
        assert_eq!(
            serialized.get("liveCaptureEnabled").and_then(|v| v.as_bool()),
            Some(true)
        );
        assert_eq!(
            serialized.get("liveChromaColor").and_then(|v| v.as_str()),
            Some("magenta")
        );
        assert_eq!(
            serialized.get("liveHidePet").and_then(|v| v.as_bool()),
            Some(true)
        );

        let round_tripped: AppSettings =
            serde_json::from_value(serialized).expect("round-trip should parse");
        assert!(round_tripped.live_capture_enabled);
        assert_eq!(round_tripped.live_chroma_color, "magenta");
        assert!(round_tripped.live_hide_pet);
    }

    #[test]
    fn opacity_defaults_normalize_and_round_trip() {
        let legacy = r#"{
            "x": null,
            "y": null,
            "scale": 1.0,
            "alwaysOnTop": true,
            "clickThroughLocked": false,
            "showKeyBubbles": true,
            "soundEnabled": true,
            "autostart": false
        }"#;
        let parsed: AppSettings = serde_json::from_str(legacy).expect("legacy json should parse");
        assert!((parsed.opacity - 1.0).abs() < 1e-6);

        assert!((normalize_opacity(0.65) - 0.65).abs() < 1e-6);
        assert!((normalize_opacity(65.0) - 0.65).abs() < 1e-6);
        assert!((normalize_opacity(0.05) - 0.20).abs() < 1e-6);
        assert!((normalize_opacity(1.8) - 1.0).abs() < 1e-6);
        assert!((normalize_opacity(150.0) - 1.0).abs() < 1e-6);
        assert!((normalize_opacity(f64::NAN) - 1.0).abs() < 1e-6);

        let mut s = AppSettings::default();
        s.opacity = normalize_opacity(0.55);
        let serialized = serde_json::to_value(&s).expect("settings should serialize");
        assert_eq!(serialized.get("opacity").and_then(|v| v.as_f64()), Some(0.55));
        let round_tripped: AppSettings =
            serde_json::from_value(serialized).expect("round-trip should parse");
        assert!((round_tripped.opacity - 0.55).abs() < 1e-6);
    }
}
