export type ProductCategory = 'Fragrances' | 'Footwear' | 'Sets';

export type FilterCategory = 'All' | ProductCategory;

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
  image: string;
  imagePosition?: string;
  imageBg: string;
  description: string;
  storyNote: string;
  availabilityLabel?: string;
  variants: ProductVariant[];
  variantHeading: string;
  details: ProductDetailRow[];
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
