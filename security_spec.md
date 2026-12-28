# Ritim — Firestore Security Spec (Phase 0 TDD)

## 1. Veri Değişmezleri (Data Invariants)

1. **Kimlik ve Sahiplik:** Her `/users/{userId}` dokümanı ve alt koleksiyon dokümanı (`habits`, `logs`, `reflections`, `reviews`) yalnızca `request.auth.uid == userId` ve `request.auth.token.email_verified == true` olan doğrulanmış sahip tarafından okunabilir ve değiştirilebilir.
2. **PII İzolasyonu:** E-posta adresi yalnızca `/users/{userId}` içinde saklanır ve `/users` üzerinde `list` sorgusu tamamen kapalıdır.
3. **Kimlik ve Zaman Bütünlüğü:** Tüm dokümanlarda `ownerId` (veya profilde `uid`) değiştirilemez; `createdAt` oluşturma anında `request.time` olmalıdır, `updatedAt` ise her oluşturma ve güncellemede `request.time` olmalıdır.
4. **Sınır ve Tip Güvenliği:** Tüm metin alanları kesin `.size()` üst sınırına sahiptir; sayısal hedeflerde `targetValue > 0` ve `stepValue > 0`; `frequencyDays` en fazla 7 elemanlıdır ve `logs` kimlikleri geçerli ID desenine uyar.
5. **Üst-Alt Senkronizasyonu:** Günlük kayıt (`/logs/{logId}`) oluşturulurken referans verilen `habitId` dokümanının ilgili kullanıcı altında var olduğu `exists()` ile doğrulanır.

## 2. Dirty Dozen Saldırı Payloadları

1. **Kimlik Sahtekarlığı (`ownerId` spoofing):** Alice oturum açıkken `habits/h1` oluşturmada `ownerId: "bob"` gönderir -> `PERMISSION_DENIED`.
2. **Doğrulanmamış E-posta:** `email_verified: false` olan bir token ile `/users/alice/habits/h1` oluşturma -> `PERMISSION_DENIED`.
3. **Çapraz Kullanıcı Okuma (PII sızıntısı):** Bob oturum açıkken `/users/alice` dokümanını `get` etmeye çalışır -> `PERMISSION_DENIED`.
4. **Kullanıcı Listesi Tarama:** Doğrulanmış bir kullanıcı `/users` koleksiyonunu `list` etmeye çalışır -> `PERMISSION_DENIED`.
5. **Gölge Alan Enjeksiyonu (Shadow Field):** `habits/h1` güncellemesinde izinli alanlar yanında `isAdmin: true` gönderir -> `PERMISSION_DENIED`.
6. **Bozuk ID Enjeksiyonu:** 200 karakterlik veya özel karakterli `habitId` (`../../evil`) ile doküman oluşturma -> `PERMISSION_DENIED`.
7. **Sınır Aşımı (Denial of Wallet):** `habits/h1` başlığına 5000 karakterlik string veya `reflection.note` içine 5000 karakter yazma -> `PERMISSION_DENIED`.
8. **Sahte Zaman Damgası:** İstemci `createdAt` alanına geçmiş bir tarih gönderir (`!= request.time`) -> `PERMISSION_DENIED`.
9. **Değişmez Alan Güncelleme:** `habits/h1` güncellemesinde `ownerId` veya `createdAt` değiştirilmeye çalışılır -> `PERMISSION_DENIED`.
10. **Değer Zehirleme (Value Poisoning):** `logs/h1_2026-12-28` güncellemesinde `value: "yuz"` veya `value: -50` gönderir -> `PERMISSION_DENIED`.
11. **Yetim Kayıt (Orphaned Log):** Var olmayan `habitId: "nonexistent"` için `/logs/nonexistent_2026-12-28` oluşturma -> `PERMISSION_DENIED`.
12. **Dizi Şişirme:** `habits/h1` içinde `frequencyDays` dizisine 20 eleman veya `reviews/r1` içinde `wins` dizisine 50 eleman gönderme -> `PERMISSION_DENIED`.
