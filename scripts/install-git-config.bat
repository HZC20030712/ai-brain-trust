@echo off
chcp 65001 >nul

echo ========================================
echo   Git 配置初始化脚本
echo   AI Brain Trust 项目
echo ========================================
echo.

REM 检查是否是管理员 (用于系统级配置)
net session >nul 2>&1
if %ERRORLEVEL%==0 (
    echo [管理员模式]
) else (
    echo [用户模式]
)

echo.
echo [1/3] 配置Git SSL后端...
git config --global http.sslbackend openssl
echo      sslbackend = openssl

echo.
echo [2/3] 配置Git推送缓冲...
git config --global http.postBuffer 524288000
echo      postBuffer = 524288000

echo.
echo [3/3] 配置连接超时...
git config --global http.lowSpeedLimit 1000
git config --global http.lowSpeedTime 60
echo      lowSpeedLimit = 1000
echo      lowSpeedTime = 60

echo.
echo ========================================
echo   Git 配置完成!
echo ========================================
echo.
echo 验证配置:
git config --global --list | findstr "http\."
echo.
pause
