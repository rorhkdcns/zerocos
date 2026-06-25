'use client';

import { useEffect, useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/supabase';

const STATUS_OPTIONS = [
  { value: 'pending',   label: '주문 접수', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'confirmed', label: '주문 확인', color: 'bg-blue-100 text-blue-700' },
  { value: 'shipped',   label: '배송 중',   color: 'bg-purple-100 text-purple-700' },
  { value: 'delivered', label: '배송 완료', color: 'bg-green-100 text-green-700' },
];

const statusLabel = (v: string) => STATUS_OPTIONS.find((s) => s.value === v)?.label ?? v;
const statusColor = (v: string) => STATUS_OPTIONS.find((s) => s.value === v)?.color ?? 'bg-gray-100 text-gray-600';

export default function OrdersPage() {
  const [orders, setOrders]           = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [expanded, setExpanded]       = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch]           = useState('');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [excelMode, setExcelMode]     = useState<'all' | 'filtered'>('filtered');
  const autoRefreshRef                = useRef<NodeJS.Timeout | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  useEffect(() => {
    if (autoRefresh) {
      autoRefreshRef.current = setInterval(fetchOrders, 30000);
    } else {
      if (autoRefreshRef.current) clearInterval(autoRefreshRef.current);
    }
    return () => { if (autoRefreshRef.current) clearInterval(autoRefreshRef.current); };
  }, [autoRefresh]);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('orders').update({ status }).eq('id', id);
    fetchOrders();
  };

  // ──────────────────────────────────────────────
  // ERP 대량등록용 엑셀 다운로드
  // 컬럼: 주문번호 / 주문일자 / 수령인 / 연락처 / 주소 /
  //        상품코드 / 상품명 / 옵션명 / 옵션값 / 수량 / 단가 / 소계 / 주문합계 / 상태
  // ──────────────────────────────────────────────
  const downloadExcel = (targetOrders: any[]) => {
    const wb = XLSX.utils.book_new();

    // ① 주문 요약 시트
    const summaryRows = targetOrders.map((o) => ({
      주문번호:   o.order_number,
      주문일자:   new Date(o.created_at).toLocaleDateString('ko-KR'),
      주문시간:   new Date(o.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      수령인:     o.receiver_name,
      연락처:     o.phone,
      배송주소:   o.address,
      주문합계:   o.total_price,
      상태:       statusLabel(o.status),
      상품수:     (o.order_items || []).length,
    }));
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    wsSummary['!cols'] = [
      { wch: 20 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 16 },
      { wch: 40 }, { wch: 12 }, { wch: 10 }, { wch: 8 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, '주문요약');

    // ② ERP 대량등록 시트 (아이템 단위 펼치기)
    const erpRows = targetOrders.flatMap((o) =>
      (o.order_items || []).map((item: any) => {
        const opts = item.selected_options || {};
        const optStr = Object.entries(opts).map(([k, v]) => `${k}:${v}`).join(' / ');
        return {
          주문번호:   o.order_number,
          주문일자:   new Date(o.created_at).toLocaleDateString('ko-KR'),
          수령인:     o.receiver_name,
          연락처:     o.phone,
          배송주소:   o.address,
          상품코드:   item.products?.code ?? '',
          상품명:     item.products?.name ?? '',
          옵션:       optStr,
          수량:       item.quantity,
          단가:       item.price,
          소계:       item.price * item.quantity,
          주문합계:   o.total_price,
          상태:       statusLabel(o.status),
        };
      })
    );
    const wsErp = XLSX.utils.json_to_sheet(erpRows);
    wsErp['!cols'] = [
      { wch: 20 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 40 },
      { wch: 14 }, { wch: 28 }, { wch: 24 }, { wch: 6 }, { wch: 10 },
      { wch: 10 }, { wch: 10 }, { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, wsErp, 'ERP대량등록');

    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `zerocos_주문_${dateStr}.xlsx`);
  };

  const getFiltered = () => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !o.order_number.toLowerCase().includes(q) &&
          !o.receiver_name.includes(search) &&
          !o.phone.includes(search)
        ) return false;
      }
      if (dateFrom) {
        if (new Date(o.created_at) < new Date(dateFrom)) return false;
      }
      if (dateTo) {
        const end = new Date(dateTo);
        end.setDate(end.getDate() + 1);
        if (new Date(o.created_at) >= end) return false;
      }
      return true;
    });
  };

  const filtered = getFiltered();

  return (
    <div>
      {/* 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-dark">주문 관리</h1>
        <div className="flex gap-2">
          <button
            className="btn-secondary"
            onClick={() => downloadExcel(filtered)}
            title="현재 필터 기준으로 다운로드"
          >
            📥 엑셀 (필터)
          </button>
          <button
            className="btn-primary"
            onClick={() => downloadExcel(orders)}
            title="전체 주문 다운로드"
          >
            📥 엑셀 (전체)
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {STATUS_OPTIONS.map((s) => {
          const count = orders.filter((o) => o.status === s.value).length;
          return (
            <div
              key={s.value}
              className="card text-center cursor-pointer hover:shadow-md transition select-none"
              onClick={() => setStatusFilter((prev) => prev === s.value ? 'all' : s.value)}
              style={{ borderLeft: statusFilter === s.value ? '4px solid #e94560' : '' }}
            >
              <div className="text-2xl font-bold text-dark">{count}</div>
              <div className="text-sm text-gray-500 mt-1">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* 필터 바 */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <input
          className="input"
          style={{ maxWidth: 220 }}
          placeholder="주문번호 / 이름 / 연락처"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          style={{ maxWidth: 140 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">전체 상태</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <input type="date" className="input" style={{ maxWidth: 160 }} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <span className="text-gray-400 text-sm">~</span>
        <input type="date" className="input" style={{ maxWidth: 160 }} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        <button className="btn-secondary" onClick={fetchOrders}>새로고침</button>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none ml-auto">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="accent-primary"
          />
          30초 자동갱신
        </label>
      </div>

      <div className="text-sm text-gray-400 mb-3">
        총 {filtered.length}건 표시 중 (전체 {orders.length}건)
      </div>

      {/* 주문 목록 */}
      {loading ? (
        <div className="text-center text-gray-400 py-20">로딩 중...</div>
      ) : (
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="card text-center text-gray-400 py-16">조건에 맞는 주문이 없습니다</div>
          )}
          {filtered.map((order) => (
            <div key={order.id} className="card">
              <div
                className="flex flex-wrap items-center justify-between gap-4 cursor-pointer"
                onClick={() => setExpanded(expanded === order.id ? null : order.id)}
              >
                <div className="flex items-center gap-4 flex-wrap">
                  <div>
                    <div className="font-bold text-dark text-sm">{order.order_number}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {new Date(order.created_at).toLocaleString('ko-KR')}
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-gray-700">{order.receiver_name}</div>
                    <div className="text-xs text-gray-400">{order.phone}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(order.status)}`}>
                    {statusLabel(order.status)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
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
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <span className="text-gray-400 text-sm">{expanded === order.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {expanded === order.id && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="mb-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                    <span className="font-medium">배송주소:</span> {order.address}
                  </div>

                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b text-xs">
                        <th className="pb-2 font-medium">상품코드</th>
                        <th className="pb-2 font-medium">상품명</th>
                        <th className="pb-2 font-medium">옵션</th>
                        <th className="pb-2 font-medium text-center">수량</th>
                        <th className="pb-2 font-medium text-right">금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(order.order_items || []).map((item: any) => (
                        <tr key={item.id} className="border-b border-gray-50">
                          <td className="py-2 text-gray-400 font-mono text-xs">{item.products?.code}</td>
                          <td className="py-2 font-medium text-gray-700">{item.products?.name || '—'}</td>
                          <td className="py-2 text-gray-400 text-xs">
                            {Object.entries(item.selected_options || {}).map(([k, v]) => `${k}: ${v}`).join(' / ') || '—'}
                          </td>
                          <td className="py-2 text-center">{item.quantity}</td>
                          <td className="py-2 text-right font-medium text-primary">
                            {(item.price * item.quantity).toLocaleString()}원
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="pt-2 text-right text-sm text-gray-500 font-medium">합계</td>
                        <td className="pt-2 text-right font-bold text-primary">
                          {order.total_price.toLocaleString()}원
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  <div className="mt-3 flex justify-end">
                    <button
                      className="btn-secondary text-xs"
                      onClick={() => downloadExcel([order])}
                    >
                      이 주문만 엑셀
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
