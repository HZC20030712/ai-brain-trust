@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo   Git Push 辅助工具 - AI Brain Trust
echo ========================================
echo.

REM 设置Git SSL配置（解决连接问题）
echo [1/4] 检查并配置Git SSL...
git config --global http.sslbackend openssl 2>nul
git config --global http.postBuffer 524288000 2>nul
git config --global http.lowSpeedLimit 1000 2>nul
 http.lowSpeedTime 60 2>nul
echogit config --global      SSL配置完成

REM 检查Git状态
echo.
echo [2/4] 检查Git状态...
cd /d "%~dp0.."

REM 获取当前分支
for /f "delims=" %%i in ('git branch --show-current 2^>nul') do set BRANCH=%%i
if "%BRANCH%"=="" set BRANCH=master

echo      当前分支: %BRANCH%

REM 检查是否有待推送的提交
for /f "delims=" %%i in ('git rev-list --count HEAD ^..origin/%BRANCH% 2^>nul') do set BEHIND=%%i
if "%BEHIND%"=="" set BEHIND=0
if %BEHIND% GTR 0 (
    echo      领先远程: %BEHIND% 个提交
) else (
    echo      已与远程同步
)

REM 显示待提交的文件
for /f "delims=" %%i in ('git status --porcelain 2^>nul') do set UNCOMMITTED=%%i
if defined UNCOMMITTED (
    echo.
    echo [3/4] 待提交的更改:
    git status --short
) else (
    echo.
    echo [3/4] 没有待提交的更改
)

REM 询问是否推送
echo.
echo [4/4] 执行推送...
echo.
echo ----------------------------------------
git push origin %BRANCH% --verbose
set PUSH_RESULT=%ERRORLEVEL%
echo ----------------------------------------
echo.

if %PUSH_RESULT%==0 (
    echo.
    echo [SUCCESS] 推送成功!
) else (
    echo.
    echo [ERROR] 推送失败 (错误码: %PUSH_RESULT%)
    echo.
    echo 常见问题解决方案:
    echo   1. 检查网络连接
    echo   2. 重新配置SSL: git config --global http.sslbackend openssl
    echo   3. 使用SSH方式: git remote set-url origin git@github.com:HZC20030712/ai-brain-trust.git
)

echo.
pause
