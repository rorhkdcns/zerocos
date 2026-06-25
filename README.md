# ZeroCos 미용재료 주문 앱

## 구조

```
zerocos/
├── supabase/        # SQL 스키마
├── app/             # React Native + Expo 앱 (고객용)
└── dashboard/       # Next.js 웹 대시보드 (사무실용)
```

## 시작하기

### 1. Supabase 설정

1. [Supabase Dashboard](https://supabase.com) 접속
2. SQL Editor에서 `supabase/schema.sql` 전체 실행
3. Storage > New bucket > `products` 버킷 생성 (Public: ON)

### 2. 웹 대시보드 실행

```bash
cd dashboard
npm install
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

### 3. Expo 앱 실행

```bash
cd app
npm install
npx expo start
```

QR 코드로 Expo Go 앱에서 실행

## 주요 기능

### 앱 (고객용)
- 상품 목록 / 검색
- 상품 상세 (이미지 슬라이더, 옵션 선택, 수량)
- 장바구니 / 주문하기
- **전화하기 버튼**: 주문 내역을 사무실에 푸시 알림으로 전송 후 전화 연결
- 주문 내역 조회

### 대시보드 (사무실용)
- 상품 등록/수정/삭제 (이미지 업로드, 옵션 관리)
- 주문 내역 조회 및 상태 변경
- 엑셀 다운로드

## 사무실 푸시 알림 설정

`app/app/(tabs)/orders.tsx`에서 앱 실행 시 자동으로 Expo Push Token을 Supabase에 등록합니다.
사무실 기기에서 앱을 한 번 실행하면 자동 등록됩니다.

## 전화번호 설정

`app/app/(tabs)/cart.tsx` 상단의 `OFFICE_PHONE` 값을 형 전화번호로 변경하세요.
