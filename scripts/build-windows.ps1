$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "Checking Node.js and Rust toolchains..."
node --version
npm --version
rustc --version
cargo --version

Write-Host "Installing locked frontend dependencies..."
npm ci

Write-Host "Running project checks..."
npm run check

Write-Host "Building frontend..."
npm run build

Write-Host "Building Windows installer..."
npm run tauri:build

Write-Host "Windows bundle output:"
Get-ChildItem -Path "src-tauri/target/release/bundle" -Recurse -File |
    Select-Object FullName, Length
