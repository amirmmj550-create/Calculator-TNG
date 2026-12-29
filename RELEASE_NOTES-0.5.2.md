# Calculator TNG 0.5.2 — Windows x64

Calculator TNG 0.5.2 packages the multilingual calculator interface as a Windows desktop application.

## Highlights

- Everyday and scientific calculator with keyboard input.
- Mathematics workspace for quadratic equations, statistics, number theory and sequences.
- Geometry workspace with coordinate plane, point table and shape measurements.
- Eight physics calculators.
- Matrix operations and supported symbolic mathematics.
- Unit conversion, stopwatch, countdown and history.
- 12 themes, four layouts and 16 language/region options, including Persian RTL.

## Verification

The supplied Windows test report records 21/21 Node.js tests and 7/7 Rust tests passing, successful build and installation, and interactive checks on Windows 11 Pro x64 Build 26300 with WebView2 Runtime 159.0.4402.78. Other Windows builds and systems without WebView2 were not tested in that run.

## Important notes

- Windows binaries are not Authenticode-signed; Windows may show a SmartScreen or unknown-publisher warning.
- The installer is configured to bootstrap WebView2, but the missing-runtime installation path was not independently verified.
- Android and Linux editions are not ready and are planned for future development.
- Symbolic mathematics covers the operations documented in the README; it is not a full computer-algebra system.

Developed with assistance from the ChatGPT Free plan. If this app is useful, please give the repository a ⭐ Star.
