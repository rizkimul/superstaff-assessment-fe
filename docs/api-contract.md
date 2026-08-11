# Kontrak API Backend

Diverifikasi langsung dari kode backend pada 2026-08-06. Repo ini tidak memuat
kode backend, jadi berkas inilah acuan tunggalnya.

**Diperbarui 2026-08-07 (F-08)** menyusul refaktor autentikasi backend
`454ed1f`, yang memindahkan login/me/refresh/logout dari `User`+`UserLogin` ke
`users`+`user_roles`+`user_sessions`. Bagian [Autentikasi](#autentikasi) ditulis
ulang; sisanya tidak berubah.

**Diperbarui 2026-08-07 (sinkronisasi T-63/T-64/T-65)** dengan empat
endpoint daftar untuk penyusun. Lihat [Alur penyusun](#alur-penyusun-skema-baru--t-63-t-64-t-65).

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
| `POST /api/v1/auth/refresh_token` | ✅ ada — **terverifikasi F-08** |
| `POST /api/v1/auth/logout` | ❌ tidak — `204` tanpa badan |
| `GET /api/v1/content_sidecar` | ❌ tidak (galat `404` justru beramplop) |
| `GET /api/v1/program_version` | ✅ ada (paginasi) |
| `GET /api/v1/program_version/{id}/curriculum` | ❌ tidak |
| `GET /api/v1/question/list` | ✅ ada (paginasi) |
| `GET /api/v1/quiz/list` | ✅ ada (paginasi) |
| `POST /api/v1/content_quiz`, `PUT /api/v1/content_quiz` | ❌ tidak |
| `GET/POST /api/v1/grading_scheme`, `POST/PUT/DELETE /api/v1/grading_scheme/component` | ❌ tidak (galat tetap beramplop) |

Jangan menormalkan perbedaan ini dengan menebak. Buat klien API-nya menerima
penanda eksplisit per endpoint.

**Galat** memakai satu bentuk seragam (T-11) dengan `detail` berisi pesan.

---

## Autentikasi

> **Ditulis ulang 2026-08-07 (F-08)** setelah refaktor `454ed1f`. Sumber data
> login kini `users` / `user_profiles` / `user_roles` / `user_sessions`, bukan
> `User` + `UserLogin`. Akun yang hanya ada di tabel `User` lama **tidak dapat
> masuk sama sekali**.

### ⚠️ Dua perilaku yang gejalanya menyesatkan

Keduanya tampak seperti frontend yang rusak, padahal bukan.

**1. `uslo: 0` — login berhasil, semua endpoint learner menolak.**

`uslo` sekarang dibaca dari tabel `user_roles`, dan bernilai **0** bila pengguna
tidak punya baris di sana. Akun seperti itu **tetap berhasil login** — token
terbit normal — lalu ditolak `403` oleh `require_known_role()` di setiap
endpoint learner.

Inilah nasib 500 akun hasil seed T-27, yang dibuat tanpa satu pun baris
`user_roles`. Bila akun demo tiba-tiba mendapat `403` di mana-mana, periksa
`uslo` pada respons login lebih dulu sebelum mencurigai klien.

**2. `GET /auth/me` dapat membalas `401 Session no longer active`** meski access
token yang dikirim masih sah. Access token tidak lagi cukup: sesi refresh yang
menaunginya bisa sudah dicabut atau kedaluwarsa di `user_sessions`.

### `POST /api/v1/auth/login`

```jsonc
// request
{ "email": "...", "password": "..." }

// response.data  (beramplop)
{
  "user_id": 1, "person": "Nama Lengkap", "email": "...", "uslo": 4,
  "access_token": "...", "refresh_token": "...",
  "expired_at": 1754400000,      // epoch detik
  "defpassword": 0,
  "info": { "first_name": null, "last_name": null, "phone": null,
            "occupation": null, "institution": null, "birthday": null,
            "updated_at": null }
}
```

| Medan | Catatan pasca-`454ed1f` |
|---|---|
| `uslo` | Nilai `Role` skema baru dari `user_roles`, **bukan** `User.user_role` lama. `0` = tanpa peran. 1 Admin · 2 Moderator · 3 Instruktur · 4 Learner · 5 Affiliator |
| `person` | Dirangkai dari `first_name` + `last_name`. Dapat berupa **string kosong** bila profil belum terisi — jangan diandalkan sebagai label yang selalu ada |
| `defpassword` | **Selalu 0.** Pemicunya tidak mungkin ada di skema baru |

### `GET /api/v1/auth/me`

Bentuk `data` sama dengan login, **kecuali `refresh_token` yang sengaja
dihilangkan** — `user_sessions` hanya menyimpan hash-nya, sehingga nilai aslinya
memang tidak dapat dikembalikan.

Dapat membalas `401 Session no longer active`; lihat peringatan di atas.

### `POST /api/v1/auth/refresh_token`

```jsonc
// request
{ "refresh_token": "..." }

// response.data  (beramplop)
{ "access_token": "...", "refresh_token": "...", "expired_at": 1754400000 }
```

**Terverifikasi F-08:** responsnya **beramplop**, dan `data` **memuat**
`refresh_token` baru hasil rotasi. Dua catatan "belum diverifikasi" sebelumnya
sudah tertutup.

**Refresh token dirotasi** (T-07/H7): nilai yang baru saja dikirim menjadi tidak
berlaku setelah respons ini, jadi klien wajib menyimpan penggantinya.

### `POST /api/v1/auth/logout`

Mencabut sesi di `user_sessions` beserta jejak `revoked_at`.

```jsonc
// request — wajib, skema LogoutData
{ "refresh_token": "..." }

// response
204 No Content        // tanpa badan, tanpa amplop
422                   // galat validasi
```

**Dibaca dari OpenAPI backend (`/openapi.json`) pada 2026-08-07**, bukan
ditebak. Dua hal yang menentukan pemakaiannya di klien:

- **Tidak ada persyaratan `security`** pada operasi ini. Header `Authorization`
  tidak diperlukan; refresh token di badan permintaan yang mengidentifikasi
  sesi — sama seperti `/auth/refresh_token`.
- **`204` berarti tanpa badan**, jadi endpoint ini ditandai `envelope: false`.

Kriteria terima F-09 menyebut `400 Refresh token not found` untuk token yang
sudah dicabut. Kode itu **tidak dideklarasikan** di OpenAPI — wajar untuk
FastAPI, karena `HTTPException` di dalam handler tidak otomatis masuk
spesifikasi. Klien tidak mencocokkan kode galat; apa pun yang datang
diperlakukan sebagai kegagalan pencabutan.

---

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

### 3b. `GET /api/v1/content_sidecar?content_item_id=1`

Satu-satunya jalur baca untuk sidecar `lesson`, `assignment`, dan
`live_session`. Izinnya `CONTENT_ITEM_READ`, dimiliki `Role.LEARNER`.

```jsonc
// response 200 — tanpa amplop
{ "content_item_id": 1, "kind": "lesson", "title": "Materi: Pengantar SQL",
  "configured": true,
  "sidecar": { ... } }        // isi berbeda per `kind`
```

`configured: false` berarti konten ada tetapi sidecar-nya belum diisi — **bukan**
galat dan **bukan** 404. Ketiganya harus dapat dibedakan di layar.

**Isi `sidecar` per `kind`** — diamati dari respons hidup 2026-08-07, karena
OpenAPI tidak mendeklarasikan bentuk responsnya sama sekali (`{}`):

| `kind` | Medan | Status |
|---|---|---|
| `lesson` | `material_key`, `material_source`, `duration_sec` | teramati |
| `quiz` | `quiz_version_id`, `time_limit_sec`, `max_attempts`, `pass_score`, `shuffle_questions` | teramati |
| `assignment` | `brief`, `due_at`, `max_score`, `is_group` | teramati |
| `live_session` | — | **belum teramati**; tidak ada di data demo |

Galat `404` justru berbentuk amplop (`{success, code, message, detail, data, meta}`)
dan memuat `detail` — sudah tertangani `extractDetail`.

> ⚠️ **Endpoint ini tidak menerima `enrollment_id`.** Karena itu ia secara
> struktural tidak dapat menerapkan prasyarat per learner: tidak ada konteks
> enrollment untuk dievaluasi. Apakah ia membatasi berdasarkan keanggotaan
> enrollment sama sekali **belum dapat diuji** — basis data demo hanya memuat
> konten 1–3, semuanya milik satu program. Lihat `docs/PROGRESS.md`.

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

**Bentuk `breakdown` — diamati dari respons hidup 2026-08-07.** Ia sebuah
**array** objek komponen:

```jsonc
"breakdown": [
  { "label": "Post Test",
    "score": null,                // angka atau null; null = backend belum/tidak
                                  // mengirim nilai, alasannya tidak disertakan
    "weight": 70,                 // satuan TIDAK dinyatakan; nilai yang teramati
                                  // (70 dan 30) mengesankan persen
    "computed": true,             // ada di respons, artinya belum terdokumentasi
    "source_kind": "quiz",        // dapat null bila komponen menunjuk konten
                                  // yang tidak dapat dinilai
    "weighted_score": 0,
    "content_item_ids": [2] }     // praktis satu elemen sejak migrasi 0015
]
```

> ⚠️ **Beda dari catatan F-08.** Entri sebelumnya di berkas ini ditulis dari
> deskripsi `app/service/grading_engine.py` di backlog, dan meleset dalam tiga
> hal: medan skornya bernama **`score`** (bukan `component_score`), `weight`
> berupa **70/30** (bukan pecahan `0.4`), dan ada medan **`computed`** yang
> tidak disebut sama sekali. Yang di atas berasal dari respons sungguhan.
>
> Klien menerima **kedua** nama medan skor, karena masing-masing punya bukti dan
> mana yang keliru belum dapat dipastikan dari repo ini.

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

---

## Alur penyusun (skema baru) — T-63, T-64, T-65

> **Ditambahkan 2026-08-07.** Empat endpoint daftar yang menutup celah navigasi
> penyusun: sebelum ini `program_version_id`, `content_item_id`, `question_id`,
> dan `quiz_id` tidak pernah dikembalikan endpoint mana pun, sehingga permukaan
> penyusunan hanya dapat dipakai oleh yang sudah mengetahui id-nya. Kelas
> masalah yang sama dengan yang T-61/T-62 tutup untuk learner.

**Belum satu pun dikonsumsi repo ini** — F-12 sampai F-14 belum dikerjakan.
Bagian ini dicatat sekarang karena berkas ini adalah cerminan kontrak, bukan
daftar endpoint yang kebetulan dipanggil hari ini.

### ⚠️ Rantai penyusunan efektif admin-only

`GET /api/v1/program_version` digerbangi `CATALOG_PROGRAM_READ`, dan izin itu
**hanya dimiliki `Role.ADMIN`**. `Role.INSTRUCTOR` memegang `QUIZ_WRITE` dan
`CONTENT_ITEM_WRITE` — ia boleh menulis — tetapi tanpa `CATALOG_PROGRAM_READ` ia
tidak dapat menemukan satu pun `program_version_id`, dan karenanya tidak dapat
mencapai `/program_version/{id}/curriculum` untuk menemukan `content_item_id`.

Konsekuensinya: seluruh rantai penyusunan hanya dapat dijalankan Admin,
meskipun izin menulisnya diberikan juga kepada Instruktur. **Diterima sebagai
batasan prototipe** (keputusan 2026-08-07) — menu penyusun hanya ditampilkan
bagi Admin, dan Instruktur diperlakukan sebagai peran tanpa tujuan di sini.
Bukan sesuatu yang diakali di klien.

### A. `GET /api/v1/program_version?program_id=5&page=1&pageSize=10`

Izin `CATALOG_PROGRAM_READ` (Admin saja). Titik masuk seluruh rantai —
`program_version_id` dibutuhkan `GET/POST /grading_scheme` dan endpoint B di
bawah. `program_id` opsional sebagai penyaring.

```jsonc
// response (amplop paginasi)
{ "data": [ { "program_version_id": 3, "program_id": 5,
              "program_title": "Bootcamp Backend", "version_no": 2,
              "status": "published", "module_count": 4 } ],
  "page": 1, "size": 1, "pageSize": 10, "totalRow": 1, "totalPage": 1 }
```

Program yang terhapus (`deleted_at`) tidak muncul — pertanyaan yang dijawab
endpoint ini adalah "apa yang bisa saya susun".

### B. `GET /api/v1/program_version/{program_version_id}/curriculum`

Izin `CONTENT_ITEM_READ`. Pohon yang sama dengan `/enrollment/{id}/curriculum`,
tetapi dicapai lewat program version, bukan enrollment — penyusun tidak
terdaftar di kelas mana pun. Tambahannya satu medan: `configured`.

```jsonc
// response 200 — TANPA amplop, array modul langsung
[ { "module_id": 1, "title": "Modul 1", "position": 1,
    "contents": [ { "content_item_id": 9, "kind": "quiz", "title": "Post Kuis 1",
                    "position": 1, "is_graded": true, "configured": true } ] } ]
```

`configured` = ada-tidaknya baris sidecar untuk konten itu. `false` **bukan
galat**: itulah keadaan seluruh 300 content item hasil seed T-27. Medan inilah
yang membuat konten terkonfigurasi dapat dibedakan tanpa memanggil
`/content_sidecar` satu per satu.

**Program version berstatus `draft` dibalas `404`**, bukan `403`, bagi pemanggil
tanpa `CONTENT_ITEM_WRITE` — `403` tetap membocorkan bahwa versi draft dengan id
itu ada. `CONTENT_ITEM_READ` juga dimiliki Learner, jadi tanpa pembatasan ini
setiap peserta didik dapat mengenumerasi kurikulum yang belum dirilis. Status
`archived` tidak dibatasi: ia pernah terbit.

`404` yang sama dipakai untuk program version yang memang tidak ada. Klien tidak
dapat — dan tidak perlu — membedakan keduanya.

### C. `GET /api/v1/question/list?page=1&pageSize=10`

Izin `QUIZ_WRITE`. Terbaru dulu (`question_id` menurun).

```jsonc
// response (amplop paginasi)
{ "data": [ { "question_id": 12, "status": "active", "version_count": 2,
              "latest_published_version_id": 34,
              "latest_published_version_no": 2,
              "kind": "single_choice", "stem": "Apa itu JOIN?" } ],
  "page": 1, "size": 1, "pageSize": 10, "totalRow": 1, "totalPage": 1 }
```

Empat medan terakhir **`null` bila soal belum punya versi terbit** — keadaan sah
untuk soal yang masih disusun, bukan galat. `stem` dan `kind` berasal dari versi
terbit terakhir, bukan dari soalnya: `questions` sendiri tidak menyimpan teks.

Daftar ini **tidak** memuat `is_correct`. Kuncinya ada di `GET /api/v1/question`
(detail satu soal), yang juga bergerbang `QUIZ_WRITE`. Bila nanti dirender di
antarmuka penyusun, ia tidak boleh sampai ke halaman learner mana pun (C3/T-03).

### D. `GET /api/v1/quiz/list?page=1&pageSize=10`

Izin `QUIZ_WRITE`. Terbaru dulu (`quiz_id` menurun).

```jsonc
// response (amplop paginasi)
{ "data": [ { "quiz_id": 7, "title": "Post Kuis SQL", "version_count": 3,
              "latest_published_version_id": 19,
              "latest_published_version_no": 3 } ],
  "page": 1, "size": 1, "pageSize": 10, "totalRow": 1, "totalPage": 1 }
```

`latest_published_version_id` adalah nilai yang langsung dipakai
`POST /api/v1/content_quiz` — itu sebabnya daftar ini membawanya. `null` bila
kuis belum punya versi terbit. Versi berstatus `archived` **tidak** ditawarkan
meski pernah terbit.

### E. `POST /api/v1/content_quiz` — pasang kuis ke content item

Sambungan terakhir rantai penyusunan. Diamati dari respons hidup pada F-13
tahap D; OpenAPI tidak dipakai sebagai sumber di sini (lihat catatan di bawah).

```jsonc
// request
{ "content_item_id": 8, "quiz_version_id": 3,
  "time_limit_sec": 1800, "pass_score": 60,
  "max_attempts": 3, "shuffle_questions": false }
```

**Hanya untuk pemasangan pertama.** Content item yang sudah punya kuis dibalas
`409` dengan pesan yang menyebut jalur benarnya:

> `Content item already has a quiz attached. Use PUT to swap versions.`

### F. `PUT /api/v1/content_quiz` — tukar versi yang terpasang

```jsonc
// request — hanya dua medan
{ "content_item_id": 8, "quiz_version_id": 6 }
```

`200`. Pengaturan lain (`time_limit_sec`, `pass_score`, `max_attempts`,
`shuffle_questions`) **dipertahankan backend** — diverifikasi F-13 tahap D
dengan menukar versi bolak-balik lalu membaca ulang `/content_sidecar`:
ketiganya tidak berubah.

Versi yang terpasang dibaca dari `GET /content_sidecar` (`kind: quiz`), karena
kurikulum penyusun hanya mengirim `configured: bool`.

> ⚠️ **Pengaturan kuis tidak dapat diubah setelah terpasang.** `POST` menolak
> dengan `409`, dan `PUT` mengabaikan medan selain `quiz_version_id`. Tidak ada
> jalur yang diketahui untuk mengubah `time_limit_sec`, `pass_score`,
> `max_attempts`, atau `shuffle_questions` sebuah content item yang sudah
> berkuis. Pertanyaan untuk backend; tidak diakali di klien.

**Belum teramati** — data demo tidak memuat kasusnya:

- Respons sukses `POST` (satu-satunya content item `kind: quiz` sudah terpasang)
- `422` untuk `quiz_version_id` yang belum terbit
- `404 Quiz content item not found.` untuk content item bukan `kind: quiz`

Ketiga pesan di atas dikutip dari komentar kode yang ditulis sebelum tahap D dan
**belum diverifikasi terhadap backend**; hanya `409` yang terkonfirmasi.

### G. Skema penilaian (F-14)

Izin `GRADING_SCHEME_MANAGE` — **Admin saja**, tidak dimiliki Learner maupun
Instruktur. Bentuk dibaca dari `/openapi.json` lalu **dikonfirmasi terhadap
respons hidup 2026-08-11**, karena OpenAPI mendeklarasikan seluruh responsnya
sebagai `{}`.

#### `GET /api/v1/grading_scheme?program_version_id=3`

```jsonc
// response 200 — tanpa amplop
{ "grading_scheme_id": 3, "program_version_id": 3,
  "pass_threshold": 60.0, "rounding": "half_up",
  "components": [
    { "component_id": 5, "content_item_id": 8,
      "content_title": "Post Test — Dasar SQL", "content_kind": "quiz",
      "source_kind": "quiz", "label": "Post Test", "weight": 70.0 } ],
  "total_weight": 100.0, "remaining_weight": 0.0, "is_valid": true }
```

**`total_weight`, `remaining_weight`, dan `is_valid` dihitung backend.** Itulah
sumber ringkasan bobot di layar; klien tidak menjumlahkan `components[].weight`
— aturan yang sama dengan `breakdown` di F-04 dan F-11.

`content_title` dan `content_kind` ikut, jadi daftar komponen dapat menyebut
konten yang ditunjuknya tanpa memanggil kurikulum lagi.

#### `POST /api/v1/grading_scheme`

```jsonc
{ "program_version_id": 3, "pass_threshold": 60.0, "rounding": "half_up" }
```

`pass_threshold` (bawaan `60`, rentang 0–100) dan `rounding` (bawaan `half_up`)
opsional. Nilai `rounding` selain bawaannya tidak didokumentasikan, jadi klien
tidak menawarkannya.

> `409 "Program version already has grading scheme 3."` — terverifikasi.
> Respons `201`-nya **belum teramati**: satu-satunya program version yang ada
> sudah punya skema, dan backend tidak menyediakan jalur membuat program version
> baru (`/program_version` hanya `GET`).

#### `POST /api/v1/grading_scheme/component`

```jsonc
// request
{ "grading_scheme_id": 3, "content_item_id": 9, "label": "Tugas ERD", "weight": 30 }

// response 201
{ "component_id": 7, "grading_scheme_id": 3, "content_item_id": 9,
  "source_kind": "assignment", "label": "Tugas ERD", "weight": 30.0,
  "total_weight": 100.0, "remaining_weight": 0.0, "is_valid": true }
```

#### `PUT /api/v1/grading_scheme/component`

`{ component_id, label?, weight? }` → `200`, membawa ringkasan bobot terbaru.

#### `DELETE /api/v1/grading_scheme/component?component_id=7`

`component_id` di **query**, bukan badan — satu-satunya di keluarga ini.

```jsonc
// response 200
{ "deleted_component_id": 6, "grading_scheme_id": 3,
  "total_weight": 70.0, "remaining_weight": 30.0, "is_valid": false }
```

`is_valid` menjadi `false` ketika total bukan 100 — jadi ia menyatakan
"bobotnya genap", bukan sekadar "tidak melebihi 100".

#### Penolakan — seluruhnya terverifikasi 2026-08-11

| Keadaan | Kode | Pesan |
|---|---|---|
| Skema sudah ada | `409` | `Program version already has grading scheme 3.` |
| Content item sudah punya komponen | `409` | `Content item already scored by component 5.` |
| Konten tak menghasilkan skor | `422` | `Content item bertipe 'lesson' tidak menghasilkan skor, sehingga tidak dapat dijadikan komponen penilaian.` |
| Total bobot melewati 100 | `422` | `total bobot akan menjadi 120.00, melebihi 100. Sisa yang tersedia: 70.00.` |

Dua catatan tentang urutannya: pemeriksaan duplikasi content item berjalan
**sebelum** pemeriksaan bobot, dan pemeriksaan `lesson` berjalan sebelum
keduanya. Jadi bobot 150 pada konten `lesson` dibalas pesan `lesson`, bukan
pesan bobot.

Pesan bobot menyebut angka hasilnya **dan** sisa kuotanya — alasan tambahan
untuk tidak menggantinya dengan validasi klien yang tahu lebih sedikit.

> **Belum teramati:** respons `GET` untuk program version yang belum punya skema.
> Klien memperlakukan `404` sebagai "belum ada skema" dan menawarkan pembuatan.

---

## Yang belum diverifikasi

Tandai di `docs/PROGRESS.md` bila ternyata berbeda saat integrasi:

- Kode galat spesifik untuk attempt kedaluwarsa dan klaim ganda
- Zona waktu `expires_at` dan `issued_at` — keduanya dikirim naif, tanpa `Z`
  maupun offset. Klien mengasumsikan **UTC**; lihat `src/lib/datetime.ts`
- Bentuk jawaban `multi_choice` pada `quiz_attempt/submit` — kontrak hanya
  mendefinisikan `selected_option_id` tunggal per entri, sementara klien
  mengirim **entri berulang** dengan `question_version_id` sama. Bila backend
  tidak menggabungkannya, nilai salah dihitung **tanpa galat yang terlihat**
- Bentuk `POST /auth/logout` (F-09) dan `GET /content_sidecar` (F-10)
- Keempat endpoint penyusun (T-63/T-64/T-65) dibaca dari kode backend,
  **belum** dari respons hidup — belum ada halaman yang memanggilnya

**Ditutup 2026-08-07 (F-08):**

- ~~Apakah respons `refresh_token` memuat refresh token baru~~ → ya, dan
  responsnya beramplop
- ~~Bentuk persis `breakdown` pada `final_grade`~~ → array komponen, lihat di atas
