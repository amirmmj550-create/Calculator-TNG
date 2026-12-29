# Calculator TNG

<p align="center">
  <strong>A versatile desktop calculator for everyday math and deeper work.</strong><br>
  Scientific calculations, geometry, matrices, physics tools and more — in one multilingual Windows app.
</p>

<p align="center">
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%20x64-6c4ce4">
  <img alt="Version" src="https://img.shields.io/badge/version-0.5.2-8b5cf6">
  <img alt="Themes" src="https://img.shields.io/badge/themes-12-9b59b6">
  <img alt="Layouts" src="https://img.shields.io/badge/layouts-4-64748b">
  <img alt="Languages" src="https://img.shields.io/badge/languages-16-0ea5e9">
</p>

## Overview

Calculator TNG is a Windows desktop calculator designed to keep quick calculations simple while bringing specialist tools into clearly separated workspaces. It combines a familiar calculator with scientific functions, mathematics utilities, geometry, physics, matrix operations, symbolic tools, unit conversion, a timer and calculation history.

The 0.5.2 release targets **Windows 10/11 x64**. Android and Linux editions are not available yet; they are planned for future development.

## Features

- **Everyday and scientific calculator** — keyboard input, common arithmetic and scientific functions.
- **Mathematics workspace** — quadratic equations, statistics, greatest common divisor (GCD), least common multiple (LCM) and arithmetic sequences.
- **Geometry workspace** — Cartesian coordinate plane, editable point table, polygon, rectangle and circle tools, area, perimeter and interior-angle calculations.
- **Physics tools** — eight focused calculators for average speed, force, kinetic energy, electrical power, pressure, density, momentum and potential energy.
- **Matrix lab** — determinant, inverse, transpose, rank, addition, subtraction and multiplication.
- **Symbolic tools** — supported differentiation, basic integration, numerical limits and equation solving. This is a focused set of operations, not a full computer-algebra system.
- **Unit converter** — length, mass, time, volume and temperature.
- **Timer and history** — stopwatch, lap tracking, countdown and calculation history.
- **Personalization** — 12 visual themes, light and dark modes, and four layouts: Classic, Dock, Studio and Command.
- **Localization** — 16 language and regional options, including Persian RTL support.

## Get the app

The [0.5.2 Releases page](https://github.com/amirmmj550-create/Calculator-TNG/releases/tag/v0.5.2) contains the official release notes. The installer and portable binaries have been prepared but are not attached to the GitHub release yet.

> **Security and compatibility:** The 0.5.2 Windows binaries are not Authenticode-signed. Windows may show a SmartScreen or unknown-publisher warning. The release was tested on Windows 11 Pro x64 (Build 26300) with WebView2 Runtime 159.0.4402.78. Other Windows builds and systems without WebView2 were not covered by that test run. The installer is configured to bootstrap WebView2 when needed, but that path was not independently verified in the reported test.

## Build from source

### Requirements

- Windows 10 or 11, x64
- Node.js 20.19 or newer and npm
- Rust stable with the MSVC toolchain
- Visual Studio C++ Build Tools and Windows SDK
- Microsoft Edge WebView2 Runtime

### Build

From the repository root in PowerShell:

```powershell
npm ci
npm run check
npm run tauri:build
```

The NSIS installer is generated under `src-tauri/target/release/bundle/nsis/`.

## Verification

The supplied Windows build report records 21/21 Node.js tests and 7/7 Rust tests passing, along with successful build, installation and interactive checks on the test machine. The JavaScript test suite can be run with `npm test`; syntax checks and the test suite run with `npm run check`.

## Technology

- Tauri 2 and Rust for the Windows desktop shell
- HTML, CSS and JavaScript for the interface
- Vite for frontend development and packaging

## Project status

- [x] Windows x64 release 0.5.2
- [ ] Android edition — planned
- [ ] Linux edition — planned

## Credits

Calculator TNG was developed with assistance from the **ChatGPT Free plan**.

## Support the project

Found Calculator TNG useful? Please give this repository a ⭐ **Star**. It helps more people discover the project.

For bugs and feature requests, use [GitHub Issues](https://github.com/amirmmj550-create/Calculator-TNG/issues).

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
