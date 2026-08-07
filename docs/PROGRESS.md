# Progres Eksekusi

Diperbarui setelah setiap task selesai. Berkas ini yang menentukan task
berikutnya, sehingga sesi baru dapat melanjutkan tanpa konteks percakapan lama.

## Task berikutnya

F-06 — Deploy & akun demo (**sedang berjalan**)

Persiapan selesai: README, konfigurasi Railway, temuan CORS. Yang tersisa
menunggu Rizki — deploy, pengisian kredensial demo, dan verifikasi tujuh asumsi
kontrak terhadap backend sungguhan. Rinciannya di `impl/F-06.md`.

**Diperbarui 2026-08-07 — F-07 terverifikasi terhadap backend sungguhan.**
Login akun demo learner → `uslo: 4`, satu kelas (*Belajar SQL Dasar*,
enrollment 1), kuis dapat dimulai (attempt 5, 3 soal), `breakdown` tak kosong.
Kelima kriteria F-07 terpenuhi. Kredensialnya tidak dicatat di repo.

Tiga asumsi kontrak ikut tertutup: `expires_at` memang **UTC**, rotasi refresh
token **berjalan**, dan **nol** `is_correct` di respons kuis. Satu asumsi
meleset — bentuk `breakdown`; kontrak sudah dikoreksi. Satu asumsi **masih
terbuka**: bentuk jawaban `multi_choice`, karena kuis demo hanya berisi soal
`single_choice`.

**Seluruh task fungsional selesai (F-01…F-05, F-08…F-11).** Yang tersisa hanya
**F-06**: deploy ke Railway, pengisian kredensial demo di README, dan
penelusuran alur di lingkungan ter-deploy — ketiganya menunggu Rizki.

Satu asumsi kontrak masih terbuka dan hanya dapat ditutup dari sisi data:
bentuk jawaban `multi_choice`, yang butuh satu soal bertipe itu di seed.

**Catatan asli 2026-08-07 — F-06 terblokir F-07.** Refaktor auth backend
(`454ed1f`) memindahkan login ke tabel `users`/`user_roles`, sehingga akun demo
harus dibuat ulang lewat `scripts/seed_test_accounts.py` dan datanya lewat
`scripts/seed_demo_program.py`. Akun tanpa baris `user_roles` tetap berhasil
login (`uslo: 0`) lalu ditolak `403` di setiap endpoint learner — gejala yang
terbaca seperti frontend rusak. Lihat F-07 di `backlog.md`.

Empat task lain lahir dari perbandingan yang sama: F-08 (selaraskan kontrak),
F-09 (keluar mencabut sesi backend), F-10 (`/content_sidecar`), F-11 (tabel
breakdown). Tidak ada kode berjalan yang rusak — sepuluh rute yang ditandai
`deprecated` ADR-011 keranjang A tak satu pun dipakai repo ini.

Dua baris "belum diverifikasi" pada tabel di bawah sudah terjawab dari kode
backend dan tinggal ditutup sebagai bagian F-08: `POST /auth/refresh_token`
**beramplop**, dan `data`-nya **memuat** `refresh_token` baru hasil rotasi.
Bentuk `breakdown` juga sudah diketahui — array komponen; lihat F-11.

## Selesai

| Task | Tanggal | Kriteria terima | Catatan |
|---|---|---|---|
| F-01 | 2026-08-06 | 4/4 terpenuhi | Diverifikasi terhadap backend tiruan, belum terhadap backend sungguhan. Konvensi `middleware.ts` menjadi `proxy.ts` di Next 16. Lihat `impl/F-01.md`. |
| F-02 | 2026-08-06 | 3/3 terpenuhi | Sama: backend tiruan, belum backend sungguhan. Kriteria "konten terkunci tidak dapat dibuka" baru terpenuhi secara pasif — belum ada konten yang dapat diklik sampai F-03. Lihat `impl/F-02.md`. |
| F-03 | 2026-08-06 | 3/3 terpenuhi | Diuji dengan `TZ=Asia/Jakarta` untuk membuktikan penanganan zona waktu. Catatan pasif F-02 kini tertutup: kuis terkunci dirender tanpa `href`, dan `start` langsung pun ditolak backend. Bentuk jawaban `multi_choice` **belum diverifikasi**. Lihat `impl/F-03.md`. |
| F-04 | 2026-08-06 | 3/3 terpenuhi | `breakdown` dirender penampil generik — diuji pada tiga bentuk berbeda (datar, bersarang, array) tanpa perubahan kode, karena bentuk sebenarnya belum diketahui. Tombol klaim sengaja selalu aktif. Lihat `impl/F-04.md`. |
| F-05 | 2026-08-06 | 3/3 terpenuhi | Diuji tanpa cookie sama sekali; backend menerima permintaan dengan `auth-header=null`. Halaman berfungsi penuh tanpa JavaScript. Sekalian mengoreksi klaim "nol JavaScript" yang keliru di F-02 dan F-04. Lihat `impl/F-05.md`. |
| F-08 | 2026-08-07 | 6/6 butir + `endpoints.me()` diputuskan | Kontrak, tipe, dan dokumen; tanpa perubahan halaman. Rotasi refresh diuji dua arah (tanpa token baru → yang lama dipertahankan; dengan token baru → dirotasi). Akun `uslo: 0` tetap boleh login. Lihat `impl/F-08.md`. |
| F-11 | 2026-08-07 | 4/4 terpenuhi | Tabel komponen dengan penampil generik F-04 sebagai cadangan, diuji pada lima bentuk. `source_kind` dibedakan tiga keadaan — absen ≠ `null`, cacat yang ketahuan saat pengujian. Tetap nol aritmetika. Diselaraskan ulang 2026-08-07 setelah bentuk sungguhan terlihat. Lihat `impl/F-11.md`. |
| F-09 | 2026-08-07 | 3/3 terpenuhi | Kontrak dibaca dari `/openapi.json` backend, bukan ditebak. Diuji terhadap backend sungguhan: refresh token yang sudah dicabut ditolak saat dipakai ulang. Cookie tetap terhapus saat backend mati; token tidak bocor ke log. Lihat `impl/F-09.md`. |
| F-10 | 2026-08-07 | 3/3 terpenuhi | Semua konten kurikulum kini bertaut. Nilai diformat dari akhiran nama medan (`_at`, `_sec`), sehingga `live_session` yang belum pernah teramati tetap terender benar tanpa kode khusus. Temuan: `/content_sidecar` tidak menerima `enrollment_id`. Lihat `impl/F-10.md`. |

## Butuh keputusan

### F-01 — `API_BASE_URL`: **terjawab**

Sudah diisi Rizki di `.env.local` (2026-08-07). Untuk deploy, nilainya
didaftarkan terpisah di dashboard Railway — berkas `.env*` tidak ikut ter-deploy.

### F-08 — celah kontrak: **terjawab dari OpenAPI backend**

Kedua celah dapat diisi tanpa menyentuh repo backend: layanan menerbitkan
spesifikasinya sendiri di `/openapi.json` (163 endpoint terdaftar). Itu kontrak
tangan pertama, bukan pengamatan runtime maupun tebakan.

`POST /auth/logout` sudah diisi saat F-09 — `{ refresh_token }` masuk, `204`
tanpa badan keluar, tanpa persyaratan `security`.
`GET /content_sidecar` diambil dari sumber yang sama saat F-10.

### F-06 — CORS: **terjawab, tidak diperlukan**

Diverifikasi dari kode saat F-06: sepuluh pemanggil backend semuanya sisi
server, dan dua-satunya `fetch()` dari browser menuju `/api/auth/*` milik
aplikasi ini sendiri. Browser tidak pernah mengirim header `Origin` ke backend,
sehingga allowlist-nya tidak pernah dievaluasi.
Keputusan: **jangan minta penambahan origin.** Allowlist deny-by-default adalah
kontrol keamanan; melonggarkannya tanpa kebutuhan adalah kemunduran. Berlaku
selama tidak ada fitur yang memanggil backend langsung dari peramban.

<!-- Format bila terisi:
### F-XX — <ringkas masalahnya>
Konteks: apa yang dicoba dan apa yang menghalangi.
Opsi: minimal dua, beserta konsekuensinya.
Rekomendasi: yang mana dan kenapa.
-->

## Temuan terhadap kontrak API

Bila kontrak di `docs/api-contract.md` ternyata berbeda dari perilaku backend
sungguhan, catat di sini — jangan diakali di klien. Perbedaan kontrak adalah
task backend.

| Endpoint | Yang tertulis | Yang sebenarnya | Dampak |
|---|---|---|---|
| ~~`POST /auth/refresh_token` — amplop~~ | Tidak ada di tabel amplop | **Beramplop** | ✅ **Ditutup F-08.** Tebakan awal benar; `endpoints.ts` tidak perlu diubah |
| ~~`POST /auth/refresh_token` — token rotasi~~ | Belum dipastikan memuat `refresh_token` baru | **Memuat**, hasil rotasi | ✅ **Ditutup F-08.** Tipe dijadikan wajib; pemeriksaan runtime tetap ada karena medan ini gagal tanpa bersuara |
| `GET /auth/me` | Bentuk `data` "sama persis dengan login" | **Tanpa `refresh_token`** — `user_sessions` hanya menyimpan hash-nya. Dapat membalas `401 Session no longer active` meski access token sah | Kontrak & komentar diperbarui di F-08. Belum ada kode yang memanggilnya, jadi tidak ada perilaku yang berubah |
| `POST /auth/login` — `uslo` | Id peran 1–5 | Dari tabel `user_roles`; **`0`** bila tanpa peran. Login tetap berhasil, lalu `403` di setiap endpoint learner | Konstanta `ROLE_NONE` ditambahkan agar kondisinya punya nama. Klien **tidak** menolak login karenanya (H5) |
| `POST /auth/login` — `person`, `defpassword` | `person` nama; `defpassword` penanda | `person` = `first_name`+`last_name`, dapat **string kosong**; `defpassword` **selalu 0** | Terdokumentasi di tipe. Keduanya tidak dirender di mana pun saat ini |
| `GET /enrollment/{id}/curriculum` | Respons hanya modul dan konten | Sesuai kontrak — tetapi tidak memuat judul program/cohort | Halaman kurikulum terpaksa menampilkan `enrollment #12` alih-alih nama kelas. Tidak diakali di klien: mencarinya lewat `/enrollment/mine` tidak andal karena berpaginasi. Saran perbaikan backend, bukan blokir |
| `GET /content_item/{id}/lock_status` | Contoh kontrak hanya kasus terkunci | Belum diuji ke backend sungguhan | Belum pasti apakah konten tanpa prasyarat mengirim `missing_prerequisites: []` atau menghilangkan fieldnya. Kode menangani keduanya |
| ~~`POST /quiz_attempt/start` — zona waktu `expires_at`~~ | Tanpa `Z`, tanpa offset | **UTC — terkonfirmasi 2026-08-07.** `"2026-08-06T21:37:30"` menghasilkan sisa tepat 30 menit; waktu lokal akan meleset 7 jam | ✅ **Ditutup.** Asumsi di `src/lib/datetime.ts` benar. Saran tetap berlaku: cantumkan zona waktu agar tidak bergantung pada asumsi |
| `POST /quiz_attempt/submit` | Entri jawaban hanya mendefinisikan `selected_option_id` **tunggal** | **Masih belum terverifikasi** — kuis demo (`content_item 2`) hanya berisi tiga soal `single_choice`, jadi tidak ada yang bisa diuji | Dikirim sebagai **entri berulang** dengan `question_version_id` sama (Opsi A). Bila backend tidak menggabungkannya, jawaban salah dihitung **tanpa galat yang terlihat**. Butuh satu soal `multi_choice` di data seed untuk menutupnya |
| `POST /quiz_attempt/start` | Memuat `attempt_no`, tidak memuat `max_attempts` | Sesuai kontrak — **tetapi `max_attempts` ada di `GET /content_sidecar`** (teramati: 3), bersama `time_limit_sec` dan `pass_score` | Datanya ternyata tersedia, hanya di endpoint lain. Halaman kuis F-03 dapat menampilkan sisa jatah tanpa perubahan backend. Saran, bukan blokir |
| `GET /content_sidecar` | OpenAPI tidak mendeklarasikan bentuk respons (`{}`) | Bentuk per `kind` diamati 2026-08-07 dan dicatat di `api-contract.md`; `live_session` **belum teramati** | Ditangani penampil bercadangan — bentuk tak dikenal tetap terender utuh |
| `GET /content_sidecar` | — | **Tidak menerima `enrollment_id`** | Secara struktural tidak dapat menerapkan prasyarat per learner. Apakah ia membatasi keanggotaan enrollment **belum dapat diuji**: basis data demo hanya memuat konten 1–3 dari satu program. **Pertanyaan untuk backend**, tidak ditambal di klien |
| `GET /final_grade` — bentuk `breakdown` | F-08 mencatat `component_score`, `weight` pecahan, tanpa `computed` — dari deskripsi `grading_engine.py` | **Respons hidup 2026-08-07:** medan skor bernama **`score`** dan dapat `null`; `weight` berupa **70/30**; ada medan **`computed`** | ✅ Kontrak dikoreksi ke bentuk teramati. Klien menerima kedua nama medan skor. **Perbedaan ini perlu dipastikan di sisi backend** — apakah `grading_engine.py` memang memakai nama lain saat serialisasi |
| `GET /final_grade` — arti `computed` | Tidak disebut | Boolean, muncul di tiap komponen | Ditampilkan mentah tanpa tafsir. Perlu didokumentasikan backend |
| `GET /final_grade` | Tidak ada penanda kelayakan klaim | Sesuai kontrak | Frontend tidak dapat memberi tahu learner sebelum ia mencoba klaim, karena izin `CERTIFICATE_SELF_SERVICE` tidak terlihat. Saran: tambahkan `can_claim_certificate` |
| `POST /certificate/claim` | Kode galat klaim ganda tidak disebut | Belum diuji ke backend sungguhan | Pesan apa pun ditampilkan apa adanya; tidak ada pencocokan kode galat di klien |
