import { User } from 'firebase/auth';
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
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CartItem, PlacedOrder } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function clampQuantity(qty: number): number {
  return Math.max(1, Math.min(10, Math.round(qty)));
}

export async function upsertUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const email = clampString(user.email ?? '', 180);
  if (!uid || !email) return;

  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const displayName = clampString(
    user.displayName || email.split('@')[0] || 'MDV Client',
    120
  );
  const photoURL = user.photoURL ? clampString(user.photoURL, 500) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
    } else {
      const updates: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) updates.photoURL = photoURL;
      await updateDoc(ref, updates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserBag(uid: string): Promise<CartItem[]> {
  const path = `users/${uid}/cart`;
  try {
    const q = query(
      collection(db, 'users', uid, 'cart'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        key: d.id,
        productId: String(data.productId),
        variantId: String(data.variantId),
        variantLabel: String(data.variantLabel),
        unitPrice: Number(data.unitPrice),
        quantity: clampQuantity(Number(data.quantity)),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCartItem(uid: string, item: CartItem): Promise<void> {
  const itemKey = `${item.productId}__${item.variantId}`;
  const path = `users/${uid}/cart/${itemKey}`;
  const ref = doc(db, 'users', uid, 'cart', itemKey);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        quantity: clampQuantity(item.quantity),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        productId: clampString(item.productId, 80),
        variantId: clampString(item.variantId, 64),
        variantLabel: clampString(item.variantLabel, 64),
        unitPrice: Number(item.unitPrice),
        quantity: clampQuantity(item.quantity),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCartItemQty(
  uid: string,
  itemKey: string,
  quantity: number
): Promise<void> {
  const path = `users/${uid}/cart/${itemKey}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'cart', itemKey), {
      quantity: clampQuantity(quantity),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCartItem(uid: string, itemKey: string): Promise<void> {
  const path = `users/${uid}/cart/${itemKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', itemKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserCart(uid: string, itemKeys: string[]): Promise<void> {
  if (itemKeys.length === 0) return;
  const path = `users/${uid}/cart`;
  try {
    const batch = writeBatch(db);
    for (const key of itemKeys.slice(0, 50)) {
      batch.delete(doc(db, 'users', uid, 'cart', key));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  const path = `users/${uid}/wishlist`;
  try {
    const q = query(
      collection(db, 'users', uid, 'wishlist'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWishlistItem(uid: string, productId: string): Promise<void> {
  const safeId = clampString(productId, 80);
  const path = `users/${uid}/wishlist/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'wishlist', safeId), {
      ownerId: uid,
      productId: safeId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWishlistItem(uid: string, productId: string): Promise<void> {
  const safeId = clampString(productId, 80);
  const path = `users/${uid}/wishlist/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wishlist', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface StoredOrder extends PlacedOrder {
  id: string;
  createdAtMs: number;
}

export async function fetchUserOrders(uid: string): Promise<StoredOrder[]> {
  const path = `users/${uid}/orders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'orders'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const list: StoredOrder[] = snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0;
      return {
        id: d.id,
        createdAtMs: ts,
        orderNumber: String(data.orderNumber),
        placedAt: String(data.placedAt),
        customerName: String(data.customerName),
        email: String(data.email),
        phone: String(data.phone),
        address: String(data.address),
        city: String(data.city),
        paymentMethod: data.paymentMethod as PlacedOrder['paymentMethod'],
        items: Array.isArray(data.items)
          ? data.items.map((item) => ({
              name: String(item.name ?? ''),
              variantLabel: String(item.variantLabel ?? ''),
              quantity: Number(item.quantity ?? 1),
              unitPrice: Number(item.unitPrice ?? 0),
            }))
          : [],
        subtotal: Number(data.subtotal),
        shipping: Number(data.shipping),
        total: Number(data.total),
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOrderRecord(uid: string, order: PlacedOrder): Promise<void> {
  const orderId = order.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `users/${uid}/orders/${orderId}`;

  const boundedItems = order.items.slice(0, 25).map((item) => ({
    name: clampString(item.name, 120),
    variantLabel: clampString(item.variantLabel, 64),
    quantity: clampQuantity(item.quantity),
    unitPrice: Number(item.unitPrice),
  }));

  try {
    await setDoc(doc(db, 'users', uid, 'orders', orderId), {
      ownerId: uid,
      orderNumber: clampString(order.orderNumber, 32),
      placedAt: clampString(order.placedAt, 64),
      customerName: clampString(order.customerName, 120),
      email: clampString(order.email, 180),
      phone: clampString(order.phone, 40),
      address: clampString(order.address, 240),
      city: clampString(order.city, 120),
      paymentMethod: order.paymentMethod,
      items: boundedItems,
      subtotal: Number(order.subtotal),
      shipping: Number(order.shipping),
      total: Number(order.total),
      status: 'confirmed',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
