# Build and security notes

- The desktop application hosts its interface locally through Tauri and WebView2; it does not load a remote website as its main UI.
- Production frontend assets are minified and source maps are not emitted.
- The native application uses a restrictive Content Security Policy and the minimal window capabilities required by its custom title bar.
- The update-notification client reads public release metadata over HTTPS. It does not silently download or install application updates.
- No signing certificate is included. The 0.5.2 release binaries are unsigned; obtain a trusted Authenticode certificate before signing future Windows builds. Keep certificate files and passwords outside source control.

## Limits

No normal desktop executable can be guaranteed impossible to inspect or reverse engineer on a machine controlled by its user. Packaging and build optimizations can raise the effort required for casual inspection but do not provide absolute secrecy or DRM.
