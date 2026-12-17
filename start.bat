@echo off
chcp 65001 >nul
echo ====================================================
echo   ScratchEdu VN - Hoc & Tu dong cham bai Scratch
echo ====================================================
echo Dang khoi dong may chu tai http://localhost:3001 ...
start "" "http://localhost:3001"
node server/src/index.js
pause
