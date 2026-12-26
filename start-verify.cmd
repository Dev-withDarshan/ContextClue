@echo off
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "PATH=%ROOT%\.tools\node;%PATH%"
set "npm_config_cache=%ROOT%\.npm-cache"
set "TEMP=%ROOT%\.tmp"
set "TMP=%ROOT%\.tmp"
if not exist "%ROOT%\.tmp" mkdir "%ROOT%\.tmp"
if not exist "%ROOT%\.npm-cache" mkdir "%ROOT%\.npm-cache"
echo === ESLint ===
call npm.cmd run lint || exit /b %errorlevel%
echo === Vitest ===
call npm.cmd test || exit /b %errorlevel%
echo === Build ===
call npm.cmd run build || exit /b %errorlevel%
echo === Audit (production only) ===
call npm.cmd audit --omit=dev || exit /b %errorlevel%
echo === All checks passed ===
