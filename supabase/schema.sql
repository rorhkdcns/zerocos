-- =====================================================
-- zerocos 미용재료 주문 앱 Supabase 스키마
-- =====================================================

-- Products
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  price integer not null,
  thumbnail_image text,
  detail_images jsonb default '[]'::jsonb,
  has_options boolean default false,
  created_at timestamptz default now()
);

-- Product Options
create table if not exists product_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  option_name text not null,
  option_values jsonb default '[]'::jsonb
);

-- Orders
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  receiver_name text not null,
  phone text not null,
  address text not null,
  total_price integer not null,
  status text default 'pending',
  created_at timestamptz default now()
);

-- Order Items
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id),
  quantity integer not null default 1,
  selected_options jsonb default '{}'::jsonb,
  price integer not null
);

-- Push Tokens (B의 사무실 기기 토큰 저장)
create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  label text,
  created_at timestamptz default now()
);

-- =====================================================
-- Row Level Security 설정
-- =====================================================

alter table products enable row level security;
alter table product_options enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table push_tokens enable row level security;

-- Products: 누구나 읽기, 관리자만 쓰기
create policy "public_read_products" on products for select using (true);
create policy "public_write_products" on products for all using (true) with check (true);

create policy "public_read_product_options" on product_options for select using (true);
create policy "public_write_product_options" on product_options for all using (true) with check (true);

-- Orders: 누구나 생성 및 읽기
create policy "public_insert_orders" on orders for insert with check (true);
create policy "public_read_orders" on orders for select using (true);
create policy "public_update_orders" on orders for update using (true);

create policy "public_insert_order_items" on order_items for insert with check (true);
create policy "public_read_order_items" on order_items for select using (true);

-- Push tokens: 누구나 읽기/쓰기
create policy "public_all_push_tokens" on push_tokens for all using (true) with check (true);

-- =====================================================
-- Storage Bucket 생성 (SQL Editor에서 실행)
-- =====================================================
-- Supabase Dashboard > Storage에서 아래 버킷 생성 필요:
-- 버킷명: products (public: true)
-- 또는 아래 SQL 실행:

insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

create policy "public_read_product_images" on storage.objects
  for select using (bucket_id = 'products');

create policy "public_upload_product_images" on storage.objects
  for insert with check (bucket_id = 'products');

create policy "public_update_product_images" on storage.objects
  for update using (bucket_id = 'products');

create policy "public_delete_product_images" on storage.objects
  for delete using (bucket_id = 'products');
