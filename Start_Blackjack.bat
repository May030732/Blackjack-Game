@echo off
cd /d "C:\Users\User\Documents\GitHub\Blackjack-Game"
title Blackjack Server - Debug Console

echo [INFO] Starting Spring Boot application...
if exist "mvnw.cmd" (
    start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:8080/frontend/index.html"
    call mvnw.cmd spring-boot:run
) else (
    mvn spring-boot:run
)

echo.
echo [INFO] Server stopped or crashed.
pause