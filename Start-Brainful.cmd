@echo off
setlocal
cd /d "%~dp0"
title Brainful - local preview
set PORT=4288
node "%~dp0server.mjs"
if errorlevel 1 pause
