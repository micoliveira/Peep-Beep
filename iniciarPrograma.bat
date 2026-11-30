@echo off

echo ===================================
echo INICIANDO BACKEND
echo ===================================

start /b cmd /k "node src/Routes/server.js"

echo ===================================
echo INICIANDO FRONTEND
echo ===================================

start /b cmd /k "npm run dev -- --host --open"

echo SISTEMA INICIADO!

pause