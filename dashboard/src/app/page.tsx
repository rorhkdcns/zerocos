import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-dark mb-3">ZeroCos 관리 대시보드</h1>
        <p className="text-gray-500 text-lg">미용재료 주문 관리 시스템</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <Link href="/products">
          <div className="card hover:shadow-md transition cursor-pointer border-l-4 border-primary">
            <div className="text-3xl mb-3">📦</div>
            <h2 className="text-xl font-bold text-dark mb-2">상품 관리</h2>
            <p className="text-gray-500 text-sm">
              상품 등록, 수정, 삭제 및 옵션 관리
            </p>
          </div>
        </Link>

        <Link href="/orders">
          <div className="card hover:shadow-md transition cursor-pointer border-l-4 border-blue-500">
            <div className="text-3xl mb-3">📋</div>
            <h2 className="text-xl font-bold text-dark mb-2">주문 관리</h2>
            <p className="text-gray-500 text-sm">
              주문 내역 확인, 상태 변경, 엑셀 다운로드
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
