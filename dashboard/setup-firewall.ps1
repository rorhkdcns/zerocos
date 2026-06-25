# ZeroCos Dashboard - 방화벽 포트 3000 열기 (관리자 권한 필요)
# 우클릭 > "PowerShell로 실행" 으로 실행하세요

$ruleName = "ZeroCos Dashboard Port 3000"

$exists = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue

if ($exists) {
    Write-Host "이미 방화벽 규칙이 존재합니다." -ForegroundColor Yellow
} else {
    New-NetFirewallRule `
        -DisplayName $ruleName `
        -Direction Inbound `
        -Protocol TCP `
        -LocalPort 3000 `
        -Action Allow
    Write-Host "방화벽 포트 3000 개방 완료!" -ForegroundColor Green
}

Write-Host ""
Write-Host "접속 주소: http://121.168.153.13:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "이제 dev-server.bat 또는 start-server.bat 을 실행하세요."
pause
