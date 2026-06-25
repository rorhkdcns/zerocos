import { useEffect, useState, useRef } from 'react';
import {
  ScrollView,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Product, ProductOption } from '../../lib/types';
import { useCartStore } from '../../store/cart';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [imgIndex, setImgIndex] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: prod } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();
      if (prod) setProduct(prod);

      const { data: opts } = await supabase
        .from('product_options')
        .select('*')
        .eq('product_id', id);
      if (opts) setOptions(opts);

      setLoading(false);
    })();
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    const missingOption = options.find((o) => !selectedOptions[o.option_name]);
    if (missingOption) {
      Alert.alert('옵션 선택', `${missingOption.option_name}을(를) 선택해주세요.`);
      return;
    }
    addItem(product, quantity, selectedOptions);
    Alert.alert('장바구니 담기', '장바구니에 추가했습니다.', [
      { text: '계속 쇼핑', style: 'cancel' },
      { text: '장바구니 보기', onPress: () => router.push('/(tabs)/cart') },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#e94560" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text>상품을 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const images = [
    ...(product.thumbnail_image ? [product.thumbnail_image] : []),
    ...(product.detail_images || []),
  ];

  return (
    <ScrollView style={styles.container}>
      {/* 이미지 슬라이더 */}
      {images.length > 0 ? (
        <View>
          <FlatList
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={styles.mainImage} />
            )}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setImgIndex(idx);
            }}
          />
          {images.length > 1 && (
            <View style={styles.dotRow}>
              {images.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === imgIndex && styles.dotActive]}
                />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={[styles.mainImage, styles.noImage]}>
          <Text style={styles.noImageText}>이미지 없음</Text>
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.code}>{product.code}</Text>
        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.price}>{product.price.toLocaleString()}원</Text>

        {/* 옵션 선택 */}
        {options.map((opt) => (
          <View key={opt.id} style={styles.optionSection}>
            <Text style={styles.optionLabel}>{opt.option_name}</Text>
            <View style={styles.optionValues}>
              {opt.option_values.map((val) => (
                <TouchableOpacity
                  key={val}
                  style={[
                    styles.optionChip,
                    selectedOptions[opt.option_name] === val && styles.optionChipActive,
                  ]}
                  onPress={() =>
                    setSelectedOptions((prev) => ({ ...prev, [opt.option_name]: val }))
                  }
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      selectedOptions[opt.option_name] === val && styles.optionChipTextActive,
                    ]}
                  >
                    {val}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* 수량 선택 */}
        <View style={styles.quantityRow}>
          <Text style={styles.quantityLabel}>수량</Text>
          <View style={styles.quantityControl}>
            <TouchableOpacity
              style={styles.qBtn}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Text style={styles.qBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qCount}>{quantity}</Text>
            <TouchableOpacity
              style={styles.qBtn}
              onPress={() => setQuantity((q) => q + 1)}
            >
              <Text style={styles.qBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.subtotal}>
          소계: {(product.price * quantity).toLocaleString()}원
        </Text>

        <TouchableOpacity style={styles.addButton} onPress={handleAddToCart}>
          <Text style={styles.addButtonText}>장바구니 담기</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mainImage: { width, height: 320, resizeMode: 'cover' },
  noImage: { backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  noImageText: { color: '#aaa' },
  dotRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ccc', marginHorizontal: 3 },
  dotActive: { backgroundColor: '#e94560' },
  body: { padding: 20 },
  code: { fontSize: 12, color: '#888', marginBottom: 4 },
  name: { fontSize: 20, fontWeight: 'bold', color: '#222', marginBottom: 8 },
  price: { fontSize: 22, fontWeight: 'bold', color: '#e94560', marginBottom: 20 },
  optionSection: { marginBottom: 16 },
  optionLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  optionValues: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  optionChipActive: { borderColor: '#e94560', backgroundColor: '#fff0f3' },
  optionChipText: { fontSize: 13, color: '#555' },
  optionChipTextActive: { color: '#e94560', fontWeight: '600' },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  quantityLabel: { fontSize: 15, fontWeight: '600', color: '#333' },
  quantityControl: { flexDirection: 'row', alignItems: 'center' },
  qBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qBtnText: { fontSize: 20, color: '#333', lineHeight: 22 },
  qCount: { fontSize: 18, fontWeight: 'bold', marginHorizontal: 20, color: '#222' },
  subtotal: { fontSize: 16, color: '#333', textAlign: 'right', marginBottom: 20 },
  addButton: {
    backgroundColor: '#e94560',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 40,
  },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
