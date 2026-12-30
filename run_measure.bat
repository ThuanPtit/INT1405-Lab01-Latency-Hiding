@echo off
chcp 65001 > nul
title LAB 1 - ARCHITECTING LATENCY HIDING
cd /d "%~dp0"
echo ====================================================================
echo   DANG CHAY DO DAC DO TRE WAN (TASK 1 vs TASK 2)
echo ====================================================================
echo.
node measure.js
echo.
echo ====================================================================
echo   DO DAC HOAN TAT. NHAN PHIM BAT KY DE DONG CUA SO.
echo   (Muon mo giao dien web: chay server.js roi vao http://localhost:4321)
echo ====================================================================
pause > nul
