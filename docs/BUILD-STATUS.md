# Windows build verification — 0.5.2

Build and interactive test report supplied with the release package; test platform: Windows 11 Pro x64, Build 26300.

- Node.js tests: 21 passed, 0 failed.
- Rust tests: 7 passed, 0 failed.
- Frontend build and Tauri Windows build: successful.
- Installer and portable package: launched and checked.
- Calculator keyboard input, history, mathematics, geometry, physics, matrices, symbolic tools, unit conversion and timer: checked.
- 12 themes, four layouts and 16 language/region options: checked, including Persian RTL.
- Update-notification online and offline connection-error behavior: checked.

## Limitations

- Only the reported Windows 11 Pro Build 26300 system was tested; other Windows builds were not covered.
- The system used WebView2 Runtime 159.0.4402.78. Installation on a system without the runtime was not independently tested.
- Installer and executable are not Authenticode-signed.
- Some visual interactions, including frame-by-frame animation and drag behavior, were not exhaustively tested.
