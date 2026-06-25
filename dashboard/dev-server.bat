@echo off
title ZeroCos Dashboard (개발 모드)
cd /d %~dp0

echo ======================================
echo  ZeroCos Dashboard 개발 서버 시작
echo  접속 주소: http://121.168.153.13:3000
echo  (개발 모드 - 코드 수정 시 즉시 반영)
echo ======================================

if not exist "node_modules" (
  echo 패키지 설치 중...
  call npm install
)

call npm run dev
pause
