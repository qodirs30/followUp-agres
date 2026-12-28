@echo off
setlocal
cd /d "%~dp0"
set "NODE_BIN="
for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined NODE_BIN set "NODE_BIN=%%N"
if not defined NODE_BIN for /d %%D in ("%APPDATA%\fnm\node-versions\v*") do if exist "%%~fD\installation\node.exe" set "NODE_BIN=%%~fD\installation\node.exe"
if not defined NODE_BIN (
  echo Node.js 20 atau lebih baru diperlukan untuk menjalankan preview lokal.
  pause
  exit /b 1
)
if not exist "node_modules\esbuild\package.json" (
  echo Jalankan npm ci di folder aplikasi sebelum membuka preview pertama kali.
  pause
  exit /b 1
)
"%NODE_BIN%" scripts\serve.mjs
if errorlevel 1 pause
