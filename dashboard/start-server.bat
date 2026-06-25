@echo off
title ZeroCos Dashboard Server
cd /d %~dp0

echo ======================================
echo  ZeroCos Dashboard 서버 시작
echo  접속 주소: http://121.168.153.13:3000
echo ======================================

:: 첫 실행 시 패키지 설치
if not exist "node_modules" (
  echo [1/2] 패키지 설치 중...
  call npm install
)

:: 빌드 후 프로덕션 서버 실행
echo [2/2] 서버 빌드 및 시작...
call npm run build && npm run start

pause
