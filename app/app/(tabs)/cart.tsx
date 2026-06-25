import { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Linking,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore } from '../../store/cart';
import { supabase } from '../../lib/supabase';
import { sendOrderPushNotification } from '../../lib/push';

const OFFICE_PHONE = '010-0000-0000'; // 형 전화번호로 교체

function generateOrderNumber() {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ZC${ymd}${rand}`;
}

export default function CartScreen() {
  const { items, removeItem, updateQuantity, clearCart, totalPrice } = useCartStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const handleOrder = async () => {
    if (items.length === 0) {
      Alert.alert('장바구니가 비어 있습니다.');
      return;
    }
    if (!name || !phone || !address) {
      Alert.alert('입력 오류', '받는분, 연락처, 주소를 모두 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      const orderNumber = generateOrderNumber();
      const total = totalPrice();

      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          receiver_name: name,
          phone,
          address,
          total_price: total,
          status: 'pending',
        })
        .select()
        .single();

      if (error || !order) throw error;

      const orderItemsPayload = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        selected_options: item.selectedOptions,
        price: item.product.price,
      }));

      await supabase.from('order_items').insert(orderItemsPayload);

      clearCart();
      Alert.alert('주문 완료', `주문번호: ${orderNumber}\n\n주문이 접수되었습니다.`);
    } catch (err) {
      Alert.alert('오류', '주문 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleCall = async () => {
    if (items.length === 0) {
      Alert.alert('장바구니가 비어 있습니다.');
      return;
    }
    if (!name || !phone || !address) {
      Alert.alert('입력 오류', '받는분, 연락처, 주소를 모두 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      const orderNumber = generateOrderNumber();
      const total = totalPrice();

      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          receiver_name: name,
          phone,
          address,
          total_price: total,
          status: 'pending',
        })
        .select()
        .single();

      if (error || !order) throw error;

      const orderItemsPayload = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        selected_options: item.selectedOptions,
        price: item.product.price,
      }));

      await supabase.from('order_items').insert(orderItemsPayload);

      // 사무실 푸시 알림 전송
      await sendOrderPushNotification(items, name, phone, address, total, orderNumber);

      clearCart();

      // 전화 연결
      Linking.openURL(`tel:${OFFICE_PHONE}`);
    } catch (err) {
      Alert.alert('오류', '처리 중 오류가 발생했습니다. 직접 전화주세요.');
      Linking.openURL(`tel:${OFFICE_PHONE}`);
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="cart-outline" size={80} color="#ddd" />
        <Text style={styles.emptyText}>장바구니가 비어 있습니다</Text>
        <Text style={styles.emptySubText}>상품 목록에서 상품을 담아보세요</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* 장바구니 상품 목록 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>담은 상품 ({items.length})</Text>
        {items.map((item, i) => (
          <View key={i} style={styles.cartItem}>
            {item.product.thumbnail_image ? (
              <Image source={{ uri: item.product.thumbnail_image }} style={styles.itemImg} />
            ) : (
              <View style={[styles.itemImg, styles.noImg]} />
            )}
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={2}>{item.product.name}</Text>
              {Object.entries(item.selectedOptions).map(([k, v]) => (
                <Text key={k} style={styles.itemOption}>{k}: {v}</Text>
              ))}
              <View style={styles.itemBottom}>
                <View style={styles.qControl}>
                  <TouchableOpacity
                    style={styles.qBtn}
                    onPress={() => updateQuantity(item.product.id, item.selectedOptions, item.quantity - 1)}
                  >
                    <Text style={styles.qBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qNum}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.qBtn}
                    onPress={() => updateQuantity(item.product.id, item.selectedOptions, item.quantity + 1)}
                  >
                    <Text style={styles.qBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.itemPrice}>
                  {(item.product.price * item.quantity).toLocaleString()}원
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => removeItem(item.product.id, item.selectedOptions)}
            >
              <Ionicons name="close" size={18} color="#999" />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* 배송 정보 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>배송 정보</Text>
        <TextInput
          style={styles.input}
          placeholder="받는 분 이름"
          value={name}
          onChangeText={setName}
          placeholderTextColor="#aaa"
        />
        <TextInput
          style={styles.input}
          placeholder="연락처 (010-0000-0000)"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholderTextColor="#aaa"
        />
        <TextInput
          style={[styles.input, styles.addressInput]}
          placeholder="배송 주소 (상세주소 포함)"
          value={address}
          onChangeText={setAddress}
          multiline
          numberOfLines={2}
          placeholderTextColor="#aaa"
        />
      </View>

      {/* 결제 정보 */}
      <View style={styles.section}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>합계</Text>
          <Text style={styles.totalPrice}>{totalPrice().toLocaleString()}원</Text>
        </View>
      </View>

      {/* 버튼 영역 */}
      <View style={styles.btnArea}>
        <TouchableOpacity
          style={[styles.callBtn, loading && styles.disabled]}
          onPress={handleCall}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="call" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.callBtnText}>전화하기 (주문 전송)</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.orderBtn, loading && styles.disabled]}
          onPress={handleOrder}
          disabled={loading}
        >
          <Text style={styles.orderBtnText}>바로 주문하기</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>
        * 전화하기 버튼을 누르면 주문 내역이 사무실로 전달되고 전화가 연결됩니다.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  emptyText: { fontSize: 18, color: '#aaa', marginTop: 16 },
  emptySubText: { fontSize: 13, color: '#ccc', marginTop: 8 },
  section: {
    backgroundColor: '#fff',
    marginBottom: 10,
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#222', marginBottom: 12 },
  cartItem: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  itemImg: { width: 64, height: 64, borderRadius: 8, marginRight: 12, backgroundColor: '#f5f5f5' },
  noImg: { backgroundColor: '#eee' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: '600', color: '#222', marginBottom: 4 },
  itemOption: { fontSize: 11, color: '#888', marginBottom: 2 },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  qControl: { flexDirection: 'row', alignItems: 'center' },
  qBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  qBtnText: { fontSize: 16, color: '#333', lineHeight: 18 },
  qNum: { fontSize: 14, fontWeight: 'bold', marginHorizontal: 10 },
  itemPrice: { fontSize: 14, fontWeight: 'bold', color: '#e94560' },
  deleteBtn: { padding: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  addressInput: { height: 70, textAlignVertical: 'top' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 16, fontWeight: '600', color: '#333' },
  totalPrice: { fontSize: 22, fontWeight: 'bold', color: '#e94560' },
  btnArea: { padding: 16, gap: 10 },
  callBtn: {
    backgroundColor: '#2ecc71',
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  orderBtn: {
    backgroundColor: '#e94560',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  orderBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  disabled: { opacity: 0.6 },
  hint: { textAlign: 'center', color: '#aaa', fontSize: 11, marginBottom: 40, paddingHorizontal: 20 },
});
