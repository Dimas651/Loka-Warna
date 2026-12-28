# Security Specification — Kataloga

## 1. Data Invariants
1. Seluruh dokumen di bawah `/users/{userId}/**` hanya dapat dibaca, dibuat, diubah, dan dihapus oleh pemilik terautentikasi (`request.auth.uid == userId` dan `email_verified == true` untuk operasi tulis).
2. `ownerId` pada setiap dokumen wajib sama dengan `request.auth.uid` saat pembuatan dan bersifat tidak dapat diubah (immutable) saat pembaruan.
3. Tidak ada field bayangan (shadow fields): setiap `create` menggunakan `hasAll` dan `hasOnly`, serta setiap `update` dibatasi dengan `affectedKeys().hasOnly(...)` dan melewati helper `isValid[Entity]()`.
4. Semua timestamp `createdAt` dan `updatedAt` divalidasi ketat dengan `request.time`. `createdAt` bersifat immutable setelah dibuat.
5. Semua path variable ID (`userId`, `itemId`, `quoteId`, `favId`, `settingId`) divalidasi dengan `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 karakter).
6. Semua string dibatasi panjang maksimumnya; `url` hanya mengizinkan string kosong atau skema `http://` / `https://`.
7. `allow list` selalu memverifikasi `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.

## 2. "Dirty Dozen" Payloads (All Must Be Denied)
1. **Cross-user read/list**: User B mencoba membaca `/users/userA/media/m1` -> `PERMISSION_DENIED`.
2. **Identity spoofing on create**: User A membuat `media` dengan `ownerId: "userB"` -> `PERMISSION_DENIED`.
3. **Unverified email write**: User dengan `email_verified: false` mencoba menulis `media` -> `PERMISSION_DENIED`.
4. **Shadow field injection on create**: Menambah field `isAdmin: true` pada `MediaItem` -> `PERMISSION_DENIED`.
5. **Shadow field injection on update**: Mengubah field `ownerId` atau menambah `role: "admin"` saat update -> `PERMISSION_DENIED`.
6. **Value poisoning on rating**: Mengirim `rating: 10` atau `rating: "bagus"` -> `PERMISSION_DENIED`.
7. **Oversized review string**: Mengirim `review` > 4000 karakter -> `PERMISSION_DENIED`.
8. **Malicious URL scheme**: Mengirim `url: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
9. **Spoofed timestamp**: Mengirim `createdAt` masa lalu atau `updatedAt` tidak sama dengan `request.time` -> `PERMISSION_DENIED`.
10. **ID poisoning**: Membuat dokumen dengan ID panjang > 128 karakter atau karakter ilegal (`foo$bar`) -> `PERMISSION_DENIED`.
11. **Invalid enum type**: Mengirim `type: "podcast"` pada `MediaItem` atau `kind: "aktor"` pada `FavoriteCreator` -> `PERMISSION_DENIED`.
12. **Immutable createdAt mutation**: Mengubah `createdAt` saat melakukan `update` -> `PERMISSION_DENIED`.
