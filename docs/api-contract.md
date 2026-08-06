# Kontrak API Backend

Diverifikasi langsung dari kode backend pada 2026-08-06. Repo ini tidak memuat
kode backend, jadi berkas inilah acuan tunggalnya.

Base URL: dari environment (`API_BASE_URL`). Swagger backend: `/docs`.

---

## ⚠️ Dua bentuk respons yang berbeda

Backend sedang dalam masa transisi (strangler fig), dan itu terlihat di bentuk
responsnya. Klien API **wajib** menangani keduanya.

**Endpoint skema lama & `/enrollment/mine` — dibungkus amplop:**

```json
{ "data": ..., "meta": {}, "success": true, "code": 200, "message": "Success" }
```

Varian paginasi menambahkan `page`, `size`, `pageSize`, `totalRow`, `totalPage`.

**Endpoint skema baru — tanpa amplop**, badan respons adalah objeknya langsung:

| Endpoint | Amplop? |
|---|---|
| `GET /api/v1/enrollment/mine` | ✅ ada (paginasi) |
| `GET /api/v1/enrollment/{id}/curriculum` | ❌ tidak |
| `GET /api/v1/content_item/{id}/lock_status` | ❌ tidak |
| `POST /api/v1/quiz_attempt/start` | ❌ tidak |
| `POST /api/v1/quiz_attempt/submit` | ❌ tidak |
| `GET /api/v1/final_grade` | ❌ tidak |
| `POST /api/v1/certificate/claim` | ❌ tidak |
| `GET /api/v1/certificate/verify` | ❌ tidak |
| `POST /api/v1/auth/login`, `GET /api/v1/auth/me` | ✅ ada |

Jangan menormalkan perbedaan ini dengan menebak. Buat klien API-nya menerima
penanda eksplisit per endpoint.

**Galat** memakai satu bentuk seragam (T-11) dengan `detail` berisi pesan.

---

## Autentikasi

### `POST /api/v1/auth/login`

```jsonc
// request
{ "email": "...", "password": "..." }

// response.data
{
  "user_id": 1, "person": "Nama", "email": "...", "uslo": 4,
  "access_token": "...", "refresh_token": "...",
  "expired_at": 1754400000,      // epoch detik
  "defpassword": 0,
  "info": { "first_name": null, "last_name": null, "phone": null,
            "occupation": null, "institution": null, "birthday": null,
            "updated_at": null }
}
```

`uslo` adalah id peran: 1 Admin · 2 Moderator · 3 Instruktur · 4 Learner · 5 Affiliator.

### `GET /api/v1/auth/me`

Bentuk `data` sama persis dengan login.

### `POST /api/v1/auth/refresh_token`

```jsonc
{ "refresh_token": "..." }        // request
{ "access_token": "...", "expired_at": 1754400000 }   // response.data
```

**Refresh token dirotasi** (T-07/H7): nilai yang baru saja dikirim menjadi tidak
berlaku setelah respons ini. Klien wajib menyimpan yang baru. Verifikasi apakah
respons memuat `refresh_token` baru; bila tidak, jangan buang yang lama sebelum
dipastikan.

Seluruh permintaan terautentikasi memakai header `Authorization: Bearer <access_token>`.

---

## Alur learner (skema baru)

### 1. `GET /api/v1/enrollment/mine?page=1&pageSize=10`

```jsonc
// response (amplop paginasi)
{ "data": [ { "enrollment_id": 12, "cohort_id": 3, "cohort_name": "Batch 1",
              "program_id": 5, "program_title": "Bootcamp Backend",
              "status": "active" } ],
  "page": 1, "size": 1, "pageSize": 10, "totalRow": 1, "totalPage": 1 }
```

`program_id` adalah id **skema baru**, tidak dapat dipetakan ke `program_id`
milik endpoint `/student/*` lama (ADR-006 memutus kaitan itu dengan sengaja).
Jangan mencoba mengorelasikan keduanya.

### 2. `GET /api/v1/enrollment/{enrollment_id}/curriculum`

```jsonc
[ { "module_id": 1, "title": "Modul 1", "position": 1,
    "contents": [ { "content_item_id": 9, "kind": "quiz", "title": "Kuis 1",
                    "position": 1, "is_graded": true } ] } ]
```

`kind`: `lesson` · `quiz` · `assignment` · `live_session`.
Hanya pemilik enrollment yang boleh membacanya; selain itu `403`.

### 3. `GET /api/v1/content_item/{content_item_id}/lock_status?enrollment_id=12`

```jsonc
{ "locked": true, "missing_prerequisites": ["Modul 1 - Lesson 1"] }
```

### 4. `POST /api/v1/quiz_attempt/start`

```jsonc
// request
{ "enrollment_id": 12, "content_item_id": 9 }

// response
{ "quiz_attempt_id": 55, "attempt_no": 1,
  "expires_at": "2026-08-06T10:15:00",
  "questions": [ { "question_version_id": 21, "stem": "...",
                   "kind": "single_choice",
                   "options": [ { "id": 88, "body": "..." } ] } ] }
```

`kind` soal: `single_choice` · `multi_choice` · `essay`.

**Tidak ada `is_correct` di mana pun** — itu disengaja (C3/T-03). Jangan pernah
menambahkan penilaian di sisi klien.

**`expires_at` berasal dari server.** Hitung mundur di layar harus dihitung dari
nilai ini, bukan dari `Date.now()` saat halaman dibuka. Timer di klien hanya
kenyamanan; penolakan sesungguhnya datang dari backend.

### 5. `POST /api/v1/quiz_attempt/submit`

```jsonc
// request
{ "quiz_attempt_id": 55,
  "answers": [ { "question_version_id": 21, "selected_option_id": 88 },
               { "question_version_id": 22, "essay_text": "jawaban" } ] }

// response
{ "quiz_attempt_id": 55, "status": "graded", "score": 80.0,
  "passed": true, "final_grade": { ... } }
```

Pengumpulan setelah `expires_at` ditolak backend. Tampilkan pesan galatnya apa
adanya — jangan disembunyikan, karena justru itu buktinya aturan ditegakkan server.

### 6. `GET /api/v1/final_grade?enrollment_id=12`

```jsonc
{ "enrollment_id": 12, "score": 82.5, "passed": true,
  "breakdown": { ... }, "computed_at": "2026-08-06T10:20:00", "stale": false }
```

`breakdown` berisi rincian per komponen penilaian — tampilkan, karena inilah yang
membuat nilai dapat ditelusuri. `stale: true` berarti sumbernya berubah dan
perhitungan ulang belum berjalan.

### 7. `POST /api/v1/certificate/claim`

```jsonc
// request
{ "enrollment_id": 12, "file_key": null }

// response
{ "certificate_id": 7, "serial": "...", "cert_type": "...", "final_score": 82.5 }
```

Butuh izin `CERTIFICATE_SELF_SERVICE`. Klaim ganda ditolak backend.

### 8. `GET /api/v1/certificate/verify?serial=...`  — tanpa autentikasi

```jsonc
{ "serial": "...", "cert_type": "...", "program_title": "...",
  "learner_name": "...", "issued_at": "...", "valid": true }
```

Respons sengaja diminimalkan (M11): tidak memuat `enrollment_id`, `final_score`,
`file_key`, maupun `revoke_reason`.

---

## Yang belum diverifikasi

Tandai di `docs/PROGRESS.md` bila ternyata berbeda saat integrasi:

- Apakah respons `refresh_token` memuat refresh token baru
- Bentuk persis `breakdown` pada `final_grade`
- Kode galat spesifik untuk attempt kedaluwarsa dan klaim ganda
