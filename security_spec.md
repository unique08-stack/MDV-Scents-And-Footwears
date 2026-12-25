# Security Specification — MDV Scents and Footwears

## 1. Data Invariants
- Every document in `/users/{userId}`, `/users/{userId}/cart/{itemKey}`, `/users/{userId}/wishlist/{productId}`, and `/users/{userId}/orders/{orderId}` is strictly private to the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- Subcollection documents (`cart`, `wishlist`, `orders`) require an existing parent profile document (`exists(/databases/$(database)/documents/users/$(userId))`) on creation and require `ownerId == request.auth.uid`.
- All timestamps (`createdAt`, `updatedAt`) are strictly verified against `request.time`.
- `uid`, `ownerId`, `productId`, `variantId`, and `createdAt` are immutable after creation.
- Orders are strictly immutable (`update` and `delete` denied) once created in terminal `'confirmed'` status.
- All document IDs (`userId`, `itemKey`, `productId`, `orderId`) are validated against `^[a-zA-Z0-9_\-]+$` with `size() <= 128`.
- All `allow list` rules explicitly verify `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated profile read**: GET `/users/alice` with `auth: null` -> `PERMISSION_DENIED`.
2. **Cross-user PII read**: GET `/users/alice` as `bob` -> `PERMISSION_DENIED`.
3. **Unverified email spoof**: CREATE `/users/alice` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow field on profile**: CREATE `/users/alice` with extra field `role: 'admin'` -> `PERMISSION_DENIED`.
5. **Owner UID spoofing on cart**: CREATE `/users/alice/cart/iris-noir__50ml` as `bob` with `ownerId: 'alice'` -> `PERMISSION_DENIED`.
6. **Cart quantity poisoning**: CREATE `/users/alice/cart/iris-noir__50ml` with `quantity: 9999` -> `PERMISSION_DENIED`.
7. **Cart update ghost field**: UPDATE `/users/alice/cart/iris-noir__50ml` with `unitPrice: 0` -> `PERMISSION_DENIED`.
8. **Client timestamp forgery**: CREATE `/users/alice/wishlist/iris-noir` with forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
9. **Oversized ID poisoning**: CREATE `/users/alice/wishlist/<200-char string>` -> `PERMISSION_DENIED`.
10. **Order tampering after confirmation**: UPDATE `/users/alice/orders/MDV-1001` changing `total` or `status` -> `PERMISSION_DENIED`.
11. **Order deletion**: DELETE `/users/alice/orders/MDV-1001` -> `PERMISSION_DENIED`.
12. **Unbounded order items array**: CREATE `/users/alice/orders/MDV-1002` with `items.size() > 25` or invalid `paymentMethod` -> `PERMISSION_DENIED`.
