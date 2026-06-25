'use client';

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { supabase, Product, ProductOption } from '@/lib/supabase';

type OptionForm = { option_name: string; option_values: string };

const emptyForm = {
  code: '',
  name: '',
  price: '',
  has_options: false,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [options, setOptions] = useState<OptionForm[]>([{ option_name: '', option_values: '' }]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [detailFiles, setDetailFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const thumbRef = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, product_options(*)')
      .order('created_at', { ascending: false });
    setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const uploadImage = async (file: File, path: string) => {
    const { data, error } = await supabase.storage
      .from('products')
      .upload(path, file, { upsert: true });
    if (error) throw error;
    const { data: url } = supabase.storage.from('products').getPublicUrl(data.path);
    return url.publicUrl;
  };

  const handleSave = async () => {
    if (!form.code || !form.name || !form.price) {
      alert('상품코드, 상품명, 가격은 필수입니다.');
      return;
    }
    setSaving(true);
    try {
      let thumbnailUrl = editProduct?.thumbnail_image || null;
      let detailUrls: string[] = editProduct?.detail_images || [];

      if (thumbnailFile) {
        const ext = thumbnailFile.name.split('.').pop();
        thumbnailUrl = await uploadImage(thumbnailFile, `thumbs/${form.code}_${Date.now()}.${ext}`);
      }

      if (detailFiles.length > 0) {
        const uploaded = await Promise.all(
          detailFiles.map((f, i) => {
            const ext = f.name.split('.').pop();
            return uploadImage(f, `details/${form.code}_${Date.now()}_${i}.${ext}`);
          })
        );
        detailUrls = [...detailUrls, ...uploaded];
      }

      const payload = {
        code: form.code,
        name: form.name,
        price: parseInt(form.price),
        thumbnail_image: thumbnailUrl,
        detail_images: detailUrls,
        has_options: form.has_options,
      };

      let productId = editProduct?.id;

      if (editProduct) {
        await supabase.from('products').update(payload).eq('id', editProduct.id);
        await supabase.from('product_options').delete().eq('product_id', editProduct.id);
      } else {
        const { data } = await supabase.from('products').insert(payload).select().single();
        productId = data?.id;
      }

      if (form.has_options && productId) {
        const validOpts = options.filter((o) => o.option_name && o.option_values);
        if (validOpts.length > 0) {
          await supabase.from('product_options').insert(
            validOpts.map((o) => ({
              product_id: productId,
              option_name: o.option_name,
              option_values: o.option_values.split(',').map((v) => v.trim()).filter(Boolean),
            }))
          );
        }
      }

      await fetchProducts();
      resetForm();
    } catch (err: any) {
      alert('저장 실패: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditProduct(product);
    setForm({
      code: product.code,
      name: product.name,
      price: String(product.price),
      has_options: product.has_options,
    });
    setOptions(
      product.product_options?.length
        ? product.product_options.map((o) => ({
            option_name: o.option_name,
            option_values: o.option_values.join(', '),
          }))
        : [{ option_name: '', option_values: '' }]
    );
    setThumbnailFile(null);
    setDetailFiles([]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    await supabase.from('products').delete().eq('id', id);
    fetchProducts();
  };

  const handleDeleteDetailImage = async (product: Product, idx: number) => {
    const newImages = product.detail_images.filter((_, i) => i !== idx);
    await supabase.from('products').update({ detail_images: newImages }).eq('id', product.id);
    fetchProducts();
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setOptions([{ option_name: '', option_values: '' }]);
    setThumbnailFile(null);
    setDetailFiles([]);
    setEditProduct(null);
    setShowForm(false);
    if (thumbRef.current) thumbRef.current.value = '';
    if (detailRef.current) detailRef.current.value = '';
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark">상품 관리</h1>
        <button
          className="btn-primary"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + 상품 등록
        </button>
      </div>

      {/* 상품 등록/수정 폼 */}
      {showForm && (
        <div className="card mb-8">
          <h2 className="text-lg font-bold mb-6 text-dark">
            {editProduct ? '상품 수정' : '새 상품 등록'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                상품코드 <span className="text-red-500">*</span>
              </label>
              <input
                className="input"
                placeholder="예: ZC-001"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                상품명 <span className="text-red-500">*</span>
              </label>
              <input
                className="input"
                placeholder="상품명 입력"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                가격 (원) <span className="text-red-500">*</span>
              </label>
              <input
                className="input"
                type="number"
                placeholder="10000"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <input
                type="checkbox"
                id="has_options"
                checked={form.has_options}
                onChange={(e) => setForm({ ...form, has_options: e.target.checked })}
                className="w-4 h-4 accent-primary"
              />
              <label htmlFor="has_options" className="text-sm font-medium text-gray-700">
                옵션 있음
              </label>
            </div>
          </div>

          {/* 이미지 업로드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                썸네일 이미지
              </label>
              {editProduct?.thumbnail_image && (
                <div className="mb-2 relative w-32 h-32">
                  <img
                    src={editProduct.thumbnail_image}
                    alt="thumbnail"
                    className="w-32 h-32 object-cover rounded-lg border"
                  />
                </div>
              )}
              <input
                ref={thumbRef}
                type="file"
                accept="image/*"
                className="input text-sm"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                상세 이미지 (여러 장 선택 가능)
              </label>
              {editProduct?.detail_images?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {editProduct.detail_images.map((img, i) => (
                    <div key={i} className="relative">
                      <img
                        src={img}
                        alt={`detail-${i}`}
                        className="w-20 h-20 object-cover rounded-lg border"
                      />
                      <button
                        onClick={() => handleDeleteDetailImage(editProduct, i)}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <input
                ref={detailRef}
                type="file"
                accept="image/*"
                multiple
                className="input text-sm"
                onChange={(e) => setDetailFiles(Array.from(e.target.files || []))}
              />
            </div>
          </div>

          {/* 옵션 설정 */}
          {form.has_options && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">옵션 설정</label>
                <button
                  className="btn-secondary text-xs"
                  onClick={() => setOptions([...options, { option_name: '', option_values: '' }])}
                >
                  + 옵션 추가
                </button>
              </div>
              <div className="space-y-3">
                {options.map((opt, i) => (
                  <div key={i} className="flex gap-3 items-center">
                    <input
                      className="input flex-1"
                      placeholder="옵션명 (예: 색상)"
                      value={opt.option_name}
                      onChange={(e) => {
                        const copy = [...options];
                        copy[i].option_name = e.target.value;
                        setOptions(copy);
                      }}
                    />
                    <input
                      className="input flex-[2]"
                      placeholder="값 입력 (쉼표로 구분: 블랙, 화이트, 브라운)"
                      value={opt.option_values}
                      onChange={(e) => {
                        const copy = [...options];
                        copy[i].option_values = e.target.value;
                        setOptions(copy);
                      }}
                    />
                    {options.length > 1 && (
                      <button
                        className="text-red-400 hover:text-red-600 text-lg"
                        onClick={() => setOptions(options.filter((_, j) => j !== i))}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                * 옵션 값은 쉼표(,)로 구분하여 입력하세요.
              </p>
            </div>
          )}

          <div className="flex gap-3 justify-end">
            <button className="btn-secondary" onClick={resetForm} disabled={saving}>
              취소
            </button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? '저장 중...' : editProduct ? '수정 완료' : '등록하기'}
            </button>
          </div>
        </div>
      )}

      {/* 검색 */}
      <div className="mb-4">
        <input
          className="input max-w-sm"
          placeholder="상품명 또는 코드 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* 상품 목록 */}
      {loading ? (
        <div className="text-center text-gray-400 py-20">로딩 중...</div>
      ) : (
        <div className="overflow-x-auto rounded-xl shadow-sm border border-gray-100">
          <table className="w-full bg-white text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">이미지</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">코드</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">상품명</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">가격</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">옵션</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">등록일</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-gray-400">
                    등록된 상품이 없습니다
                  </td>
                </tr>
              )}
              {filtered.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-gray-50 hover:bg-gray-50 transition"
                >
                  <td className="px-4 py-3">
                    {product.thumbnail_image ? (
                      <img
                        src={product.thumbnail_image}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded-lg border"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-300 text-xs">
                        없음
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-500">{product.code}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{product.name}</td>
                  <td className="px-4 py-3 font-bold text-primary">
                    {product.price.toLocaleString()}원
                  </td>
                  <td className="px-4 py-3">
                    {product.has_options ? (
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                        옵션 {product.product_options?.length || 0}개
                      </span>
                    ) : (
                      <span className="text-gray-300">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {new Date(product.created_at).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        className="btn-secondary text-xs"
                        onClick={() => handleEdit(product)}
                      >
                        수정
                      </button>
                      <button
                        className="btn-danger text-xs"
                        onClick={() => handleDelete(product.id)}
                      >
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
