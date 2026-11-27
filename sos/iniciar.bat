@echo off
title SOS Chamados
node -v >nul 2>&1 || (echo Node.js nao encontrado. Instale em https://nodejs.org & pause & exit /b)
echo Abra http://localhost:3000 no navegador (Ctrl+C para parar)
node server.js
pause
