'use client';

import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase, Order } from '@/lib/supabase';

const STATUS_OPTIONS = [
  { value: 'pending', label: '주문 접수', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'confirmed', label: '주문 확인', color: 'bg-blue-100 text-blue-700' },
  { value: 'shipped', label: '배송 중', color: 'bg-purple-100 text-purple-700' },
  { value: 'delivered', label: '배송 완료', color: 'bg-green-100 text-green-700' },
];

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_OPTIONS.find((o) => o.value === status) || {
    label: status,
    color: 'bg-gray-100 text-gray-600',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.color}`}>{s.label}</span>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('orders').update({ status }).eq('id', id);
    fetchOrders();
  };

  const downloadExcel = () => {
    const rows = orders.flatMap((order) =>
      (order.order_items || []).map((item: any) => ({
        주문번호: order.order_number,
        주문일자: new Date(order.created_at).toLocaleDateString('ko-KR'),
        받는분: order.receiver_name,
        연락처: order.phone,
        주소: order.address,
        상품코드: item.products?.code || '',
        상품명: item.products?.name || '',
        옵션: JSON.stringify(item.selected_options),
        수량: item.quantity,
        단가: item.price,
        소계: item.price * item.quantity,
        합계: order.total_price,
        상태: STATUS_OPTIONS.find((s) => s.value === order.status)?.label || order.status,
      }))
    );

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '주문목록');
    XLSX.writeFile(wb, `zerocos_orders_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchSearch =
      o.order_number.includes(search) ||
      o.receiver_name.includes(search) ||
      o.phone.includes(search);
    return matchStatus && matchSearch;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark">주문 관리</h1>
        <button className="btn-primary" onClick={downloadExcel}>
          📥 엑셀 다운로드
        </button>
      </div>

      {/* 필터 */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          className="input max-w-xs"
          placeholder="주문번호, 이름, 연락처 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input max-w-xs"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">전체 상태</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn-secondary" onClick={fetchOrders}>
          새로고침
        </button>
      </div>

      {/* 통계 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {STATUS_OPTIONS.map((s) => {
          const count = orders.filter((o) => o.status === s.value).length;
          return (
            <div key={s.value} className="card text-center cursor-pointer hover:shadow-md transition"
              onClick={() => setStatusFilter(s.value === statusFilter ? 'all' : s.value)}>
              <div className="text-2xl font-bold text-dark">{count}</div>
              <div className="text-sm text-gray-500 mt-1">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* 주문 목록 */}
      {loading ? (
        <div className="text-center text-gray-400 py-20">로딩 중...</div>
      ) : (
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="card text-center text-gray-400 py-16">주문이 없습니다</div>
          )}
          {filtered.map((order) => (
            <div key={order.id} className="card">
              <div
                className="flex flex-wrap items-center justify-between gap-4 cursor-pointer"
                onClick={() => setExpanded(expanded === order.id ? null : order.id)}
              >
                <div className="flex items-center gap-4">
                  <div>
                    <div className="font-bold text-dark">{order.order_number}</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {new Date(order.created_at).toLocaleString('ko-KR')}
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-gray-700">{order.receiver_name}</div>
                    <div className="text-xs text-gray-400">{order.phone}</div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-bold text-primary text-lg">
                    {order.total_price.toLocaleString()}원
                  </span>
                  <select
                    className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary"
                    value={order.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-400">{expanded === order.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {expanded === order.id && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  {/* 배송 정보 */}
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                    <p>
                      <span className="font-medium">주소:</span> {order.address}
                    </p>
                  </div>

                  {/* 주문 아이템 */}
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2 font-medium">상품코드</th>
                        <th className="pb-2 font-medium">상품명</th>
                        <th className="pb-2 font-medium">옵션</th>
                        <th className="pb-2 font-medium">수량</th>
                        <th className="pb-2 font-medium text-right">금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(order.order_items || []).map((item: any) => (
                        <tr key={item.id} className="border-b border-gray-50">
                          <td className="py-2 text-gray-400 font-mono text-xs">
                            {item.products?.code}
                          </td>
                          <td className="py-2 font-medium text-gray-700">
                            {item.products?.name || '상품 정보 없음'}
                          </td>
                          <td className="py-2 text-gray-400 text-xs">
                            {Object.entries(item.selected_options || {})
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(', ') || '-'}
                          </td>
                          <td className="py-2">{item.quantity}</td>
                          <td className="py-2 text-right font-medium text-primary">
                            {(item.price * item.quantity).toLocaleString()}원
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
