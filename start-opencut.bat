@echo off
title OpenCut 실행 중...
cd /d "%~dp0"

echo OpenCut 서버를 시작합니다...
start "OpenCut Server" cmd /k bun run dev:web

echo 서버가 준비될 때까지 잠시 기다립니다...
timeout /t 6 /nobreak >nul

start "" "http://127.0.0.1:3000"
exit
