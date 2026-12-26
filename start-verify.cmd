@echo off
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
pushd "%ROOT%" || exit /b 1
set "PATH=%ROOT%\.tools\node;%PATH%"
set "npm_config_cache=%ROOT%\.npm-cache"
set "TEMP=%ROOT%\.tmp"
set "TMP=%ROOT%\.tmp"
if not exist "%ROOT%\.tmp" mkdir "%ROOT%\.tmp"
if not exist "%ROOT%\.npm-cache" mkdir "%ROOT%\.npm-cache"
echo === ESLint ===
call npm.cmd run lint || goto :fail
echo === Vitest ===
call npm.cmd test || goto :fail
echo === Build ===
call npm.cmd run build || goto :fail
echo === Audit (production only) ===
call npm.cmd audit --omit=dev || goto :fail
echo === All checks passed ===
popd
exit /b 0

:fail
set "RC=%ERRORLEVEL%"
popd
exit /b %RC%
