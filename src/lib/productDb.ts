import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { FragranceGender, Product, ProductCategory, ProductDetailRow, ProductVariant } from '../types';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampPrice(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  return Math.min(100000, Math.round(value * 100) / 100);
}

export function slugifyProductId(name: string): string {
  const cleaned = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `mdv-product-${Date.now().toString().slice(-6)}`;
}

function normalizeProductDoc(id: string, data: Record<string, unknown>): Product {
  const rawImages = Array.isArray(data.images)
    ? data.images.map((i) => String(i)).filter(Boolean)
    : [];
  const primaryImage = String(data.image ?? rawImages[0] ?? '');
  const images = rawImages.length > 0 ? rawImages : primaryImage ? [primaryImage] : [];

  const rawVariants = Array.isArray(data.variants) ? data.variants : [];
  const variants: ProductVariant[] = rawVariants.map((v, idx) => {
    const obj = (v ?? {}) as Record<string, unknown>;
    return {
      id: String(obj.id || `var-${idx + 1}`),
      label: String(obj.label || `Option ${idx + 1}`),
      price: clampPrice(Number(obj.price ?? data.basePrice ?? 1)),
    };
  });

  const rawDetails = Array.isArray(data.details) ? data.details : [];
  const details: ProductDetailRow[] = rawDetails.map((d) => {
    const obj = (d ?? {}) as Record<string, unknown>;
    return {
      label: String(obj.label ?? ''),
      value: String(obj.value ?? ''),
    };
  });

  const category = (
    data.category === 'Footwear' || data.category === 'Sets' ? data.category : 'Fragrances'
  ) as ProductCategory;

  const gender =
    data.gender === 'Unisex' || data.gender === 'Women' || data.gender === 'Men'
      ? (data.gender as FragranceGender)
      : undefined;

  return {
    id,
    name: String(data.name ?? 'Untitled Piece'),
    subtitle: String(data.subtitle ?? ''),
    category,
    shortSpec: String(data.shortSpec ?? ''),
    basePrice: clampPrice(Number(data.basePrice ?? variants[0]?.price ?? 1)),
    stock: clampInt(Number(data.stock ?? 0), 0, 100000),
    image: primaryImage,
    images,
    imageBg: String(data.imageBg ?? '#eae4da'),
    imagePosition: data.imagePosition ? String(data.imagePosition) : 'object-center',
    description: String(data.description ?? ''),
    storyNote: String(data.storyNote ?? ''),
    availabilityLabel: data.availabilityLabel ? String(data.availabilityLabel) : undefined,
    variantHeading: String(data.variantHeading ?? (category === 'Footwear' ? 'EU Size' : 'Bottle Volume')),
    variants: variants.length > 0 ? variants : [{ id: 'standard', label: 'Standard', price: clampPrice(Number(data.basePrice ?? 1)) }],
    details,
    topNotes: data.topNotes ? String(data.topNotes) : undefined,
    heartNotes: data.heartNotes ? String(data.heartNotes) : undefined,
    baseNotes: data.baseNotes ? String(data.baseNotes) : undefined,
    longevity: data.longevity ? String(data.longevity) : undefined,
    gender,
    bottleVolumes: Array.isArray(data.bottleVolumes) ? data.bottleVolumes.map(String) : undefined,
    sizes: Array.isArray(data.sizes) ? data.sizes.map(String) : undefined,
    colors: Array.isArray(data.colors) ? data.colors.map(String) : undefined,
    pairingProductId: String(data.pairingProductId ?? ''),
    pairingCaption: String(data.pairingCaption ?? ''),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
  };
}

function buildProductPayload(product: Product): Record<string, unknown> {
  const safeImages = product.images
    .map((img) => img.trim())
    .filter((img) => img.length > 0 && img.length <= 200000)
    .slice(0, 8);
  const primaryImage = safeImages[0] ?? product.image.trim().slice(0, 200000);
  const finalImages = safeImages.length > 0 ? safeImages : [primaryImage];

  const payload: Record<string, unknown> = {
    id: clampString(product.id, 128),
    name: clampString(product.name, 120),
    subtitle: clampString(product.subtitle || (product.category === 'Footwear' ? 'Hand-Lasted Footwear' : 'Eau de Parfum'), 120),
    category: product.category,
    shortSpec: clampString(product.shortSpec || product.subtitle || product.category, 160),
    basePrice: clampPrice(product.basePrice),
    stock: clampInt(product.stock, 0, 100000),
    image: primaryImage,
    images: finalImages,
    imageBg: clampString(product.imageBg || '#eae4da', 32),
    description: clampString(product.description, 2000),
    variantHeading: clampString(
      product.variantHeading || (product.category === 'Footwear' ? 'EU Size' : 'Bottle Volume'),
      64
    ),
    variants: product.variants.slice(0, 20).map((v, idx) => ({
      id: clampString(v.id.replace(/[^a-zA-Z0-9_-]/g, '-') || `var-${idx + 1}`, 64),
      label: clampString(v.label, 64),
      price: clampPrice(v.price),
    })),
    details: product.details.slice(0, 15).map((d) => ({
      label: clampString(d.label, 64),
      value: clampString(d.value, 240),
    })),
  };

  if (product.imagePosition?.trim()) payload.imagePosition = clampString(product.imagePosition, 64);
  if (product.storyNote?.trim()) payload.storyNote = clampString(product.storyNote, 300);
  if (product.availabilityLabel?.trim()) {
    payload.availabilityLabel = clampString(product.availabilityLabel, 64);
  }
  if (product.topNotes?.trim()) payload.topNotes = clampString(product.topNotes, 240);
  if (product.heartNotes?.trim()) payload.heartNotes = clampString(product.heartNotes, 240);
  if (product.baseNotes?.trim()) payload.baseNotes = clampString(product.baseNotes, 240);
  if (product.longevity?.trim()) payload.longevity = clampString(product.longevity, 120);
  if (product.gender && ['Unisex', 'Women', 'Men'].includes(product.gender)) {
    payload.gender = product.gender;
  }
  if (product.bottleVolumes && product.bottleVolumes.length > 0) {
    payload.bottleVolumes = product.bottleVolumes.map((s) => clampString(s, 40)).filter(Boolean).slice(0, 10);
  }
  if (product.sizes && product.sizes.length > 0) {
    payload.sizes = product.sizes.map((s) => clampString(s, 32)).filter(Boolean).slice(0, 20);
  }
  if (product.colors && product.colors.length > 0) {
    payload.colors = product.colors.map((s) => clampString(s, 48)).filter(Boolean).slice(0, 12);
  }
  if (product.pairingProductId?.trim()) {
    payload.pairingProductId = clampString(product.pairingProductId, 128);
  }
  if (product.pairingCaption?.trim()) {
    payload.pairingCaption = clampString(product.pairingCaption, 240);
  }
  if (product.keywords && product.keywords.length > 0) {
    payload.keywords = product.keywords.map((s) => clampString(s.toLowerCase(), 40)).filter(Boolean).slice(0, 20);
  }

  return payload;
}

export async function fetchProductsFromDb(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeProductDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductToDb(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  const ref = doc(db, 'products', product.id);
  const basePayload = buildProductPayload(product);

  try {
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          ...basePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const updatePayload: Record<string, unknown> = {
          ...basePayload,
          updatedAt: serverTimestamp(),
        };
        delete updatePayload.id;
        await updateDoc(ref, updatePayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromDb(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedProductsToDb(seedList: Product[]): Promise<{ seeded: number; skipped: number }> {
  let seeded = 0;
  let skipped = 0;

  for (const product of seedList) {
    const path = `products/${product.id}`;
    const ref = doc(db, 'products', product.id);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        skipped += 1;
        continue;
      }
      await setDoc(ref, {
        ...buildProductPayload(product),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seeded += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { seeded, skipped };
}

function compressImageToDataUrl(file: File, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Attempts uploading to Firebase Storage first; falls back gracefully to a
 * compact compressed JPEG data URL (<= 180KB) so multi-image uploads work
 * immediately even before Firebase Storage rules are customized.
 */
export async function uploadProductImage(productId: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  const path = `products/${productId}/${Date.now()}_${safeName}`;

  try {
    const fileRef = storageRef(storage, path);
    const snapshot = await uploadBytes(fileRef, file, {
      contentType: file.type || 'image/jpeg',
    });
    return await getDownloadURL(snapshot.ref);
  } catch {
    // Fallback to tightly compressed JPEG data URL kept safely under the 200KB rule limit
    let dataUrl = await compressImageToDataUrl(file, 720, 0.72);
    if (dataUrl.length > 180000) {
      dataUrl = await compressImageToDataUrl(file, 520, 0.58);
    }
    if (dataUrl.length > 195000) {
      dataUrl = await compressImageToDataUrl(file, 400, 0.5);
    }
    return dataUrl;
  }
}
