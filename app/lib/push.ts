import { supabase } from './supabase';
import { CartItem } from './types';

export async function sendOrderPushNotification(
  cartItems: CartItem[],
  receiverName: string,
  phone: string,
  address: string,
  totalPrice: number,
  orderNumber: string
) {
  const { data: tokens } = await supabase.from('push_tokens').select('token');
  if (!tokens || tokens.length === 0) return;

  const body = cartItems
    .map((item) => {
      const opts = Object.values(item.selectedOptions).join(', ');
      return `${item.product.name}${opts ? ` (${opts})` : ''} x${item.quantity}`;
    })
    .join('\n');

  const messages = tokens.map((t) => ({
    to: t.token,
    sound: 'default',
    title: `📦 새 주문 [${orderNumber}]`,
    body: `받는분: ${receiverName}\n연락처: ${phone}\n주소: ${address}\n\n${body}\n\n합계: ${totalPrice.toLocaleString()}원`,
    data: { orderNumber, screen: 'orders' },
    priority: 'high',
  }));

  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messages),
  });
}
