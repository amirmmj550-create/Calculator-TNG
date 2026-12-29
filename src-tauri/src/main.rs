#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::time::Duration;

use semver::Version;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

const RELEASES_URL: &str = "https://calculator-tng-updates.amirmmj550.workers.dev/api/v1/releases";
const MAX_RESPONSE_BYTES: usize = 512 * 1024;

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Release {
    version: String,
    channel: String,
    published_at: String,
    min_supported_version: Option<String>,
    #[serde(default)]
    notes: HashMap<String, String>,
}

#[derive(Debug, Deserialize)]
struct ReleaseListResponse {
    #[serde(default)]
    releases: Vec<Release>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateCheckResult {
    current_version: String,
    latest_version: Option<String>,
    update_available: bool,
    latest_notes: HashMap<String, String>,
    published_at: Option<String>,
    releases: Vec<Release>,
}

fn version_is_newer(latest: &str, current: &str) -> Result<bool, String> {
    let latest = Version::parse(latest).map_err(|_| "نسخه دریافتی معتبر نیست.".to_string())?;
    let current = Version::parse(current).map_err(|_| "نسخه نصب‌شده معتبر نیست.".to_string())?;
    Ok(latest > current)
}

fn decode_release_payload(bytes: &[u8]) -> Result<Vec<Release>, String> {
    if bytes.len() > MAX_RESPONSE_BYTES {
        return Err("پاسخ سرویس نسخه‌ها بیش از حد بزرگ است.".to_string());
    }
    let payload: ReleaseListResponse = serde_json::from_slice(bytes)
        .map_err(|_| "پاسخ سرویس نسخه‌ها قابل خواندن نیست.".to_string())?;
    let mut releases = payload.releases;
    releases.retain(|release| {
        release.channel == "stable"
            && Version::parse(&release.version).is_ok()
            && release.notes.len() <= 16
            && release.notes.values().all(|note| note.len() <= 2000)
    });
    releases.sort_by(|a, b| {
        let a_version = Version::parse(&a.version).expect("validated above");
        let b_version = Version::parse(&b.version).expect("validated above");
        b_version.cmp(&a_version)
    });
    Ok(releases)
}

#[tauri::command]
async fn check_for_updates(app: tauri::AppHandle) -> Result<UpdateCheckResult, String> {
    let current_version = app.package_info().version.to_string();
    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .connect_timeout(Duration::from_secs(4))
        .timeout(Duration::from_secs(8))
        .user_agent(concat!("Calculator-TNG/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|_| "ساخت اتصال بررسی نسخه ممکن نشد.".to_string())?;

    let response = client
        .get(RELEASES_URL)
        .query(&[("channel", "stable"), ("limit", "100")])
        .send()
        .await
        .map_err(|_| "سرویس نسخه‌ها در دسترس نیست.".to_string())?;

    if !response.status().is_success() {
        return Err(format!("سرویس نسخه‌ها پاسخ {} داد.", response.status().as_u16()));
    }
    let content_type = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();
    if !content_type.to_ascii_lowercase().starts_with("application/json") {
        return Err("قالب پاسخ سرویس نسخه‌ها معتبر نیست.".to_string());
    }
    if response.content_length().is_some_and(|length| length > MAX_RESPONSE_BYTES as u64) {
        return Err("پاسخ سرویس نسخه‌ها بیش از حد بزرگ است.".to_string());
    }
    let mut response = response;
    let mut bytes = Vec::with_capacity(response.content_length().unwrap_or(0) as usize);
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|_| "دریافت اطلاعات نسخه کامل نشد.".to_string())?
    {
        if bytes.len().saturating_add(chunk.len()) > MAX_RESPONSE_BYTES {
            return Err("پاسخ سرویس نسخه‌ها بیش از حد بزرگ است.".to_string());
        }
        bytes.extend_from_slice(&chunk);
    }
    let releases = decode_release_payload(&bytes)?;

    let latest = releases.first().cloned();
    let latest_version = latest.as_ref().map(|release| release.version.clone());
    let latest_notes = latest.as_ref().map(|release| release.notes.clone()).unwrap_or_default();
    let published_at = latest.as_ref().map(|release| release.published_at.clone());
    let update_available = match latest_version.as_deref() {
        Some(version) => version_is_newer(version, &current_version)?,
        None => false,
    };

    Ok(UpdateCheckResult {
        current_version,
        latest_version,
        update_available,
        latest_notes,
        published_at,
        releases,
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check_for_updates])
        .run(tauri::generate_context!())
        .expect("Calculator TNG could not start");
}

#[cfg(test)]
mod tests {
    use super::{decode_release_payload, version_is_newer};

    #[test]
    fn detects_a_new_patch_release() {
        assert_eq!(version_is_newer("0.5.3", "0.5.2").unwrap(), true);
    }

    #[test]
    fn does_not_report_the_same_version_as_an_update() {
        assert_eq!(version_is_newer("0.5.2", "0.5.2").unwrap(), false);
    }

    #[test]
    fn compares_numeric_parts_not_lexicographically() {
        assert_eq!(version_is_newer("0.10.0", "0.9.9").unwrap(), true);
    }

    #[test]
    fn final_release_is_newer_than_its_prerelease() {
        assert_eq!(version_is_newer("1.0.0", "1.0.0-rc.1").unwrap(), true);
    }

    #[test]
    fn rejects_invalid_version_strings() {
        assert!(version_is_newer("0.5", "0.5.2").is_err());
    }

    #[test]
    fn ignores_prereleases_from_the_stable_feed() {
        let payload = br#"{"releases":[{"version":"0.6.0-beta.1","channel":"beta","publishedAt":"2026-12-29","notes":{}},{"version":"0.5.2","channel":"stable","publishedAt":"2026-12-29","notes":{"en":"Stable"}}]}"#;
        let releases = decode_release_payload(payload).unwrap();
        assert_eq!(releases.len(), 1);
        assert_eq!(releases[0].version, "0.5.2");
    }

    #[test]
    fn rejects_oversized_responses() {
        let payload = vec![b' '; super::MAX_RESPONSE_BYTES + 1];
        assert!(decode_release_payload(&payload).is_err());
    }
}