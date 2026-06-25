import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZeroCos 관리 대시보드',
  description: '미용재료 주문 관리 시스템',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="min-h-screen flex flex-col">
          {/* Header */}
          <header className="bg-dark text-white shadow-lg">
            <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
              <Link href="/" className="text-xl font-bold text-primary">
                ZeroCos 관리자
              </Link>
              <nav className="flex gap-6">
                <Link
                  href="/products"
                  className="text-gray-300 hover:text-white transition text-sm font-medium"
                >
                  상품 관리
                </Link>
                <Link
                  href="/orders"
                  className="text-gray-300 hover:text-white transition text-sm font-medium"
                >
                  주문 관리
                </Link>
              </nav>
            </div>
          </header>

          {/* Main */}
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
            {children}
          </main>

          <footer className="text-center text-gray-400 text-xs py-4">
            ZeroCos 관리 대시보드 © 2025
          </footer>
        </div>
      </body>
    </html>
  );
}
