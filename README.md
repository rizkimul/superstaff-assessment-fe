# Prototipe Frontend LMS

Backend berada di repo terpisah (`assessment`) dan sudah ter-deploy; repo ini
hanya mengonsumsi API-nya

**Utamakan alur dan integrasi, bukan tampilan.** Antarmukanya sengaja polos.

---

## Akun demo

> **Diisi sebelum pengumpulan.** Gunakan akun learner khusus demo — bukan akun
> siapa pun yang sungguhan — dengan kata sandi sekali pakai yang diganti setelah
> penilaian selesai.

| Peran   | Email                   | Kata sandi |
| ------- | ----------------------- | ---------- |
| Learner | `learner01@example.com` | `dev123`   |
| Learner | `learner02@example.com` | `dev123`   |
| Learner | `learner03@example.com` | `dev123`   |
| Learner | `learner04@example.com` | `dev123`   |
| Learner | `learner05@example.com` | `dev123`   |

URL ter-deploy: `<ISI>`

Akun ini memang sengaja dipublikasikan agar penilai dapat masuk tanpa bertanya.

---

## Coba dalam lima menit

Urutan ini menelusuri seluruh alur sekaligus memperlihatkan empat aturan yang
ditegakkan **server**, bukan oleh tampilan.

**1. Masuk** → otomatis diarahkan ke daftar kelas.

**2. Buktikan token tidak dapat dicuri (H12).**
Buka DevTools → _Application_:

- _Cookies_ → ada `session`, bertanda **HttpOnly** dan **Secure**
- _Local Storage_ dan _Session Storage_ → **kosong**

Lalu jalankan di Console:

```js
document.cookie; // cookie sesi tidak muncul
localStorage.length; // 0
```

Token tidak pernah sampai ke browser. Pada frontend lama, satu celah XSS berarti
pengambilalihan akun; di sini tidak ada yang bisa dibaca JavaScript.

**3. Buka sebuah kelas** → pohon modul dan konten, terurut `position`.
Konten yang prasyaratnya belum terpenuhi tampil **tergembok** beserta daftar
prasyaratnya, dan tidak punya tautan sama sekali.

**4. Kerjakan kuis yang terbuka** → tekan _Mulai kuis_.
Hitung mundur berasal dari `expires_at` milik server, bukan dari jam browser.

**5. Buktikan batas waktu ditegakkan server (H5).**
Tunggu hitung mundur habis — atau ubah angkanya lewat DevTools, terserah — lalu
tetap tekan **Kirim jawaban**. Tombolnya sengaja tidak dinonaktifkan.

Backend menolak, dan pesannya ditampilkan apa adanya. Pada sistem lama, batas
waktu hanya ditegakkan di klien sehingga bisa dimatikan lewat devtools.

**6. Buka _Lihat nilai akhir & sertifikat_** → skor beserta **rincian per
komponen** dari `breakdown`, bukan hanya angka akhir. Itu yang membuat nilai
dapat ditelusuri dan disengketakan.

**7. Klaim sertifikat** → muncul `serial`. Salin.

**8. Buktikan klaim ganda ditolak.** Tekan **Klaim lagi**. Backend menolak.
Tombolnya dibiarkan aktif justru supaya penolakan itu bisa diperlihatkan.

**9. Buktikan verifikasi publik bekerja tanpa autentikasi (M11).**
Buka **jendela penyamaran**, kunjungi `/verify`, tempel serialnya.
Terverifikasi — tanpa login, tanpa cookie, tanpa satu baris pun JavaScript yang
dibutuhkan untuk berfungsi.

Responsnya sengaja diminimalkan: tanpa `enrollment_id`, `final_score`,
`file_key`, maupun `revoke_reason`.

> Langkah 3–8 membutuhkan akun demo yang datanya sudah disiapkan: terdaftar di
> sebuah kelas, punya kuis yang dapat dikerjakan, dan nilai yang lulus.

> ⚠️ **Soal `multi_choice` belum dapat dijawab.** Kontrak hanya mendefinisikan
> satu `selected_option_id` per entri jawaban. Klien mengirim beberapa entri
> dengan `question_version_id` sama — satu-satunya susunan yang struktur itu
> izinkan — dan backend membalas `500`. Mengirim satu opsi saja diterima tetapi
> dinilai salah.
>
> Ini cacat backend yang menunggu keputusan, dan sengaja **tidak** ditambal di
> klien: menebak bentuk kawat yang lain berarti mengulangi kesalahan yang sama.
> Galatnya ditampilkan apa adanya — kegagalan yang terlihat lebih baik daripada
> jawaban yang salah dihitung diam-diam. Rincian di `docs/PROGRESS.md`.

---

## Alur yang tercakup

| Task | Halaman                          | Endpoint                                                                                        |
| ---- | -------------------------------- | ----------------------------------------------------------------------------------------------- |
| F-01 | `/login`                         | `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh_token`                                  |
| F-02 | `/classes`, `/classes/[id]`      | `GET /enrollment/mine`, `GET /enrollment/{id}/curriculum`, `GET /content_item/{id}/lock_status` |
| F-03 | `/classes/[id]/quiz/[contentId]` | `POST /quiz_attempt/start`, `POST /quiz_attempt/submit`                                         |
| F-04 | `/classes/[id]/grade`            | `GET /final_grade`, `POST /certificate/claim`                                                   |
| F-05 | `/verify`                        | `GET /certificate/verify` (tanpa autentikasi)                                                   |

Seluruh alur dapat ditelusuri dari daftar kelas **tanpa satu pun id diketik
manual** — itu sebabnya endpoint T-61 dan T-62 dibuat di backend.

---

## Menjalankan lokal

Prasyarat: **Node ≥ 20.9**.

```bash
npm install
npm run dev
```

Satu variabel environment yang perlu diisi, di `.env.local`:

| Variabel       | Isi                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------- |
| `API_BASE_URL` | URL backend, **tanpa** `/api/v1` di ujungnya — prefiks itu sudah ada di `src/lib/api/endpoints.ts` |

**Tidak ada variabel `NEXT_PUBLIC_*`**, dan itu disengaja. Hanya variabel
berawalan itu yang terkirim ke browser; tidak ada nilai di proyek ini yang boleh
berada di sana.

Perintah lain:

```bash
npm run build      # build produksi
npm run start      # jalankan hasil build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

---

## Deploy (Railway)

Railway mendeteksi Next.js secara otomatis: `npm run build` lalu `npm run start`.
`next start` sudah membaca env `PORT` dan mengikat ke `0.0.0.0`, jadi tidak ada
konfigurasi tambahan yang wajib.

**Variabel environment yang harus didaftarkan di dashboard Railway** — berkas
`.env*` ada di `.gitignore` dan **tidak** ikut ter-deploy:

| Variabel                         | Wajib            | Keterangan                                                                |
| -------------------------------- | ---------------- | ------------------------------------------------------------------------- |
| `API_BASE_URL`                   | Ya               | Tanpa ini, setiap halaman gagal dengan pesan dari `src/lib/api/client.ts` |
| `SERVER_ACTIONS_ALLOWED_ORIGINS` | Hanya bila perlu | Lihat di bawah                                                            |

### Bila kuis dan klaim sertifikat gagal, tapi halaman lain normal

Gejala khas di belakang proxy: _"Invalid Server Actions request"_. Next
membandingkan header `Origin` dengan `Host` sebagai perlindungan CSRF untuk
Server Action, dan proxy dapat membuat keduanya berbeda.

Perbaikannya tanpa mengubah kode — daftarkan hostnya:

```
SERVER_ACTIONS_ALLOWED_ORIGINS=nama-app.up.railway.app
```

Kosongkan bila tidak dibutuhkan; mengisinya tanpa alasan melonggarkan
perlindungan CSRF-nya.

### Cookie sesi butuh HTTPS

Di produksi, cookie sesi dikirim dengan flag `Secure`. Bila aplikasi diakses
lewat HTTP polos, login akan tampak berhasil tetapi sesi tidak pernah tersimpan.
Railway menyediakan HTTPS secara otomatis, jadi ini hanya relevan bila memakai
domain kustom yang belum ber-TLS.

### CORS tidak perlu diubah

Backend memakai allowlist CORS deny-by-default (T-10/H6), dan asumsi awal adalah
origin frontend harus didaftarkan. **Itu tidak diperlukan.**

CORS adalah mekanisme peramban, sementara di aplikasi ini peramban tidak pernah
memanggil backend. Semua permintaan bersifat server→server melalui route handler
dan Server Component. Yang dipanggil browser hanya endpoint milik aplikasi ini
sendiri (`/api/auth/*`), yang satu origin.

Menambahkan origin yang tidak dibutuhkan ke allowlist berarti melonggarkan
kontrol keamanan tanpa imbalan. Bila suatu saat ada fitur yang memanggil backend
langsung dari peramban, barulah pendaftaran itu diperlukan.

---

## Keputusan arsitektur

Catatan lengkap per task ada di [`docs/impl/`](docs/impl/), masing-masing memuat
bagian **Penjelasan untuk belajar**. Ringkasnya:

**Token tidak pernah menyentuh browser.** Route handler Next berperan sebagai
BFF tipis yang menyimpan access dan refresh token dalam satu cookie `httpOnly`.
Menutup H12.

**Refresh dijalankan proaktif di `src/proxy.ts`.** Server Component tidak
diizinkan menulis cookie, sehingga refresh yang terjadi saat render tidak dapat
menyimpan refresh token hasil rotasi (T-07/H7) — dan sesi justru mati. Proxy
berjalan sebelum render, di tempat cookie masih bisa ditulis.

**Bentuk respons dinyatakan eksplisit per endpoint** di
`src/lib/api/endpoints.ts`, tidak ditebak dari isi. Backend sedang masa transisi
dan mengembalikan dua bentuk berbeda.

**Klien tidak pernah menjadi penjaga.** Tombol kirim jawaban dan tombol klaim
sengaja tetap aktif meski akan ditolak. Penolakan backend adalah buktinya aturan
ditegakkan server — menyembunyikannya menghapus bukti itu.

**Tidak ada penilaian di sisi klien.** Kunci jawaban memang tidak pernah dikirim
(C3), dan `breakdown` tidak pernah dijumlahkan ulang untuk memeriksa `score`.

**Galat backend ditampilkan apa adanya**, termasuk penolakan `403` kepemilikan.

---

## Batasan yang diketahui

Ditulis terbuka karena menyembunyikannya lebih buruk daripada mengakuinya.

- **Asumsi kontrak yang belum terverifikasi** tercatat di
  [`docs/PROGRESS.md`](docs/PROGRESS.md). Yang paling berisiko: bentuk jawaban
  `multi_choice`, karena kontrak hanya mendefinisikan satu opsi per entri.
- **Penyatuan refresh token hanya berlaku dalam satu proses.** Bila berjalan di
  banyak instance, dua instance masih dapat berlomba me-refresh.
- **Judul program dan judul kuis tidak ditampilkan** — endpoint terkait tidak
  mengembalikannya, dan ini tidak diakali di klien.
- **Tidak ada uji otomatis.** Verifikasi dilakukan manual terhadap backend
  tiruan yang meniru kontrak; catatan bukti ada di tiap `docs/impl/F-0X.md`.
- **Sisa jatah percobaan kuis tidak ditampilkan** — respons `start` memuat
  `attempt_no` tetapi tidak `max_attempts`.
