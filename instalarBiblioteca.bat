@echo off

title INSTALADOR BEEP_BEEP-IF

echo ===================================
echo INSTALANDO DEPENDENCIAS NODE
echo ===================================

call npm install

echo ===================================
echo INSTALANDO REACT HOOK FORM
echo ===================================

call npm install react-hook-form

echo.
echo ===================================
echo INSTALANDO MYSQL2 .js
echo ===================================

call npm install mysql2

echo.
echo ===================================
echo INSTALANDO NODEMAILER
echo ===================================

call npm install nodemailer

echo.
echo ===================================
echo CRIANDO BANCO E TABELAS
echo ===================================

call node src/Database/bd.js

echo.
echo ===================================
echo INSTALACAO FINALIZADA!
echo ===================================

pause