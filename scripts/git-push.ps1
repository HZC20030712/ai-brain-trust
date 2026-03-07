# Git Push Helper Script for AI Brain Trust
# 解决GitHub连接问题，自动配置SSL

param(
    [string]$Branch = "master",
    [switch]$Force,
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

function Write-Status {
    param([string]$Message, [string]$Type = "Info")
    $colors = @{
        "Info"    = "White"
        "Success" = "Green"
        "Warning" = "Yellow"
        "Error"   = "Red"
    }
    Write-Host "[$Type] $Message" -ForegroundColor $colors[$Type]
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Git Push Helper - AI Brain Trust" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 配置Git SSL
Write-Status "配置Git SSL..." "Info"
git config --global http.sslbackend openssl 2>$null
git config --global http.postBuffer 524288000 2>$null
git config --global http.lowSpeedLimit 1000 2>$null
git config --global http.lowSpeedTime 60 2>$null
Write-Status "SSL配置完成 (openssl)" "Success"

# 2. 检查网络
Write-Status "检查网络连接..." "Info"
try {
    $response = Test-NetConnection -ComputerName github.com -Port 443 -WarningAction SilentlyContinue
    if ($response.TcpTestSucceeded) {
        Write-Status "GitHub:443 连接正常" "Success"
    } else {
        Write-Status "GitHub:443 连接失败" "Error"
        Write-Status "尝试使用HTTP..." "Warning"
    }
} catch {
    Write-Status "网络检测跳过: $_" "Warning"
}

# 3. 进入项目目录
Set-Location $ProjectRoot

# 4. 显示状态
Write-Status "Git状态:" "Info"
$status = git status --short
if ($status) {
    $status | ForEach-Object { Write-Host "  $_" -ForegroundColor Yellow }
} else {
    Write-Host "  (工作目录干净)" -ForegroundColor Gray
}

# 5. 显示提交历史
Write-Status "最近提交:" "Info"
git log --oneline -3 | ForEach-Object { Write-Host "  $_" -ForegroundColor Gray }

# 6. 获取分支信息
$currentBranch = git branch --show-current
if (-not $currentBranch) { $currentBranch = $Branch }

$behind = git rev-list --count HEAD..origin/$currentBranch 2>$null
if (-not $behind) { $behind = 0 }

Write-Host ""
Write-Host "  分支: $currentBranch" -ForegroundColor Cyan
Write-Host "  领先远程: $behind 个提交" -ForegroundColor $(if ($behind -gt 0) { "Yellow" } else { "Green" })

# 7. 执行推送
Write-Host ""
if ($behind -eq 0 -and -not $Force) {
    Write-Status "已是最新，无需推送" "Info"
} else {
    Write-Status "开始推送..." "Info"
    Write-Host ""

    $pushResult = git push origin $currentBranch 2>&1

    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Status "推送成功!" "Success"
    } else {
        Write-Host ""
        Write-Status "推送失败" "Error"

        # 诊断错误
        if ($pushResult -match "schannel") {
            Write-Host ""
            Write-Host "检测到SSL错误，尝试修复..." -ForegroundColor Yellow
            git config --global http.sslbackend openssl
            git push origin $currentBranch
        }

        if ($LASTEXITCODE -ne 0) {
            Write-Host ""
            Write-Host "手动解决方案:" -ForegroundColor Yellow
            Write-Host "  1. 重置SSL: git config --global http.sslbackend openssl" -ForegroundColor Gray
            Write-Host "  2. 清理代理: git config --global --unset-all http.proxy" -ForegroundColor Gray
            Write-Host "  3. SSH方式: git remote set-url origin git@github.com:HZC20030712/ai-brain-trust.git" -ForegroundColor Gray
        }
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
