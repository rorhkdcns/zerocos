import { useEffect, useState, useCallback } from 'react';
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { supabase } from '../../lib/supabase';
import { Order, OrderItem } from '../../lib/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '주문 접수', color: '#f39c12' },
  confirmed: { label: '주문 확인', color: '#3498db' },
  shipped: { label: '배송 중', color: '#9b59b6' },
  delivered: { label: '배송 완료', color: '#2ecc71' },
};

const PHONE_STORAGE_KEY = 'my_phone_number';

export default function OrdersScreen() {
  const [orders, setOrders] = useState<(Order & { order_items: OrderItem[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [myPhone, setMyPhone] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    registerPushToken();
    loadMyPhone();
  }, []);

  const loadMyPhone = async () => {
    const saved = await AsyncStorage.getItem(PHONE_STORAGE_KEY);
    if (saved) {
      setMyPhone(saved);
      fetchOrders(saved);
    } else {
      setLoading(false);
    }
  };

  const registerPushToken = async () => {
    if (!Device.isDevice) return;
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    await supabase
      .from('push_tokens')
      .upsert({ token }, { onConflict: 'token' });
  };

  const fetchOrders = async (phone: string) => {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .eq('phone', phone)
      .order('created_at', { ascending: false });
    if (data) setOrders(data as any);
    setLoading(false);
    setRefreshing(false);
  };

  const handleSetPhone = () => {
    Alert.prompt(
      '내 연락처 등록',
      '주문 시 입력한 연락처를 입력하면 주문내역을 볼 수 있습니다.',
      async (input) => {
        if (!input) return;
        await AsyncStorage.setItem(PHONE_STORAGE_KEY, input);
        setMyPhone(input);
        setLoading(true);
        fetchOrders(input);
      },
      'plain-text',
      myPhone
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#e94560" />
      </View>
    );
  }

  if (!myPhone) {
    return (
      <View style={styles.center}>
        <Ionicons name="person-circle-outline" size={80} color="#ddd" />
        <Text style={styles.noPhoneText}>연락처를 등록하면{'\n'}내 주문내역을 확인할 수 있습니다</Text>
        <TouchableOpacity style={styles.setPhoneBtn} onPress={handleSetPhone}>
          <Text style={styles.setPhoneBtnText}>연락처 등록</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.phoneRow}>
        <Text style={styles.phoneLabel}>조회 중인 연락처: {myPhone}</Text>
        <TouchableOpacity onPress={handleSetPhone}>
          <Text style={styles.changePhone}>변경</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchOrders(myPhone);
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="receipt-outline" size={60} color="#ddd" />
            <Text style={styles.emptyText}>주문내역이 없습니다</Text>
          </View>
        }
        renderItem={({ item }) => {
          const status = STATUS_MAP[item.status] || { label: item.status, color: '#999' };
          const isOpen = expanded === item.id;
          return (
            <TouchableOpacity
              style={styles.orderCard}
              onPress={() => setExpanded(isOpen ? null : item.id)}
              activeOpacity={0.85}
            >
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderNumber}>{item.order_number}</Text>
                  <Text style={styles.orderDate}>
                    {new Date(item.created_at).toLocaleDateString('ko-KR')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <View style={[styles.statusBadge, { backgroundColor: status.color + '22' }]}>
                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                  </View>
                  <Text style={styles.orderTotal}>{item.total_price.toLocaleString()}원</Text>
                </View>
              </View>

              {isOpen && (
                <View style={styles.itemList}>
                  {item.order_items?.map((oi: any) => (
                    <View key={oi.id} style={styles.oi}>
                      <Text style={styles.oiName}>
                        {oi.products?.name || '상품 정보 없음'} ×{oi.quantity}
                      </Text>
                      {Object.entries(oi.selected_options || {}).map(([k, v]) => (
                        <Text key={k} style={styles.oiOpt}>{k}: {v as string}</Text>
                      ))}
                      <Text style={styles.oiPrice}>
                        {(oi.price * oi.quantity).toLocaleString()}원
                      </Text>
                    </View>
                  ))}
                  <View style={styles.deliveryInfo}>
                    <Text style={styles.dLabel}>받는분: {item.receiver_name}</Text>
                    <Text style={styles.dLabel}>주소: {item.address}</Text>
                  </View>
                </View>
              )}

              <Ionicons
                name={isOpen ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#aaa"
                style={{ alignSelf: 'center', marginTop: 8 }}
              />
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  phoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 14,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  phoneLabel: { fontSize: 13, color: '#555' },
  changePhone: { fontSize: 13, color: '#e94560', fontWeight: '600' },
  list: { padding: 12 },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderNumber: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  orderDate: { fontSize: 12, color: '#888', marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
    alignSelf: 'flex-end',
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  orderTotal: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  itemList: { marginTop: 12, borderTopWidth: 1, borderColor: '#f0f0f0', paddingTop: 12 },
  oi: { marginBottom: 8 },
  oiName: { fontSize: 13, fontWeight: '600', color: '#333' },
  oiOpt: { fontSize: 11, color: '#888' },
  oiPrice: { fontSize: 12, color: '#e94560', fontWeight: '600', marginTop: 2 },
  deliveryInfo: { borderTopWidth: 1, borderColor: '#f0f0f0', paddingTop: 8, marginTop: 8 },
  dLabel: { fontSize: 12, color: '#666', marginBottom: 2 },
  noPhoneText: { fontSize: 15, color: '#888', textAlign: 'center', marginVertical: 16, lineHeight: 24 },
  setPhoneBtn: { backgroundColor: '#e94560', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12 },
  setPhoneBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  emptyText: { color: '#aaa', marginTop: 12, fontSize: 14 },
});
