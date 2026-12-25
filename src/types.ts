export type ProductCategory = 'Fragrances' | 'Footwear' | 'Sets';

export type FilterCategory = 'All' | ProductCategory;

export type FragranceGender = 'Unisex' | 'Women' | 'Men';

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface ProductDetailRow {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  shortSpec: string;
  basePrice: number;
  stock: number;
  image: string;
  images: string[];
  imagePosition?: string;
  imageBg: string;
  description: string;
  storyNote: string;
  availabilityLabel?: string;
  variants: ProductVariant[];
  variantHeading: string;
  details: ProductDetailRow[];
  // Perfume fields
  topNotes?: string;
  heartNotes?: string;
  baseNotes?: string;
  longevity?: string;
  gender?: FragranceGender;
  bottleVolumes?: string[];
  // Footwear fields
  sizes?: string[];
  colors?: string[];
  pairingProductId: string;
  pairingCaption: string;
  keywords: string[];
}

export interface CartItem {
  key: string; // `${productId}__${variantId}`
  productId: string;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

export interface PlacedOrder {
  orderNumber: string;
  placedAt: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  paymentMethod: 'Card' | 'Bank Transfer' | 'Cash on Delivery';
  items: {
    name: string;
    variantLabel: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
}
