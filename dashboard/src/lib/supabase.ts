import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Product = {
  id: string;
  code: string;
  name: string;
  price: number;
  thumbnail_image: string | null;
  detail_images: string[];
  has_options: boolean;
  created_at: string;
  product_options?: ProductOption[];
};

export type ProductOption = {
  id: string;
  product_id: string;
  option_name: string;
  option_values: string[];
};

export type Order = {
  id: string;
  order_number: string;
  receiver_name: string;
  phone: string;
  address: string;
  total_price: number;
  status: string;
  created_at: string;
  order_items?: OrderItem[];
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  selected_options: Record<string, string>;
  price: number;
  products?: Product;
};
