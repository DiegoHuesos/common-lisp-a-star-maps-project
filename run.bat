@echo off
setlocal

rem Enter Project before resolving Node.js or npm on PATH.
pushd "%~dp0Project" || exit /b 1

where.exe node.exe >nul 2>&1
if errorlevel 1 (
    echo Install Node.js and add it to PATH before running this launcher. 1>&2
    popd
    exit /b 1
)

where.exe npm.cmd >nul 2>&1
if errorlevel 1 (
    echo npm.cmd was not found on PATH. Install Node.js with npm. 1>&2
    popd
    exit /b 1
)

call npm.cmd start
set "launch_status=%ERRORLEVEL%"
popd
exit /b %launch_status%
