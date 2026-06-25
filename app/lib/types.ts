export interface Product {
  id: string;
  code: string;
  name: string;
  price: number;
  thumbnail_image: string | null;
  detail_images: string[];
  has_options: boolean;
  created_at: string;
  product_options?: ProductOption[];
}

export interface ProductOption {
  id: string;
  product_id: string;
  option_name: string;
  option_values: string[];
}

export interface Order {
  id: string;
  order_number: string;
  receiver_name: string;
  phone: string;
  address: string;
  total_price: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered';
  created_at: string;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  selected_options: Record<string, string>;
  price: number;
  products?: Product;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedOptions: Record<string, string>;
}
