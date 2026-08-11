# Progres Eksekusi

Diperbarui setelah setiap task selesai. Berkas ini yang menentukan task
berikutnya, sehingga sesi baru dapat melanjutkan tanpa konteks percakapan lama.

## Task berikutnya

**Tidak ada.** Seluruh backlog F-01…F-16 selesai.

**Diperbarui 2026-08-11 — F-14 selesai.** Halaman skema penilaian di
`/manage/programs/{id}/grading`: baca skema, buat skema, tambah/ubah/hapus
komponen. Ringkasan bobot (`total_weight`, `remaining_weight`, `is_valid`)
datang dari backend — nol aritmetika di klien. Bagian G ditambahkan ke
`api-contract.md`; sebelumnya `grading_scheme` tidak ada di kontrak sama sekali,
dan OpenAPI mendeklarasikan seluruh responsnya sebagai `{}`. Keempat penolakan
terverifikasi terhadap backend sungguhan. Lihat `impl/F-14.md`.

**Diperbarui 2026-08-11 — F-13 tahap D selesai; F-13 selesai seluruhnya.**
Pemasangan kuis ke content item lewat `POST /content_quiz`, penukaran versi lewat
`PUT`, dan versi terpasang dibaca dari `/content_sidecar`. Rantai penyusunan kini
tersambung ujung ke ujung tanpa satu pun id diketik manual. Diuji terhadap
backend sungguhan dengan akun Admin; `409` "Use PUT to swap versions" terverifikasi,
penukaran versi diuji bolak-balik lalu **dikembalikan ke keadaan semula**
(`quiz_version #3` pada content item #8). Bagian E dan F ditambahkan ke
`api-contract.md` — sebelumnya endpoint ini tidak ada di kontrak sama sekali.
Lihat `impl/F-13.md`.

**F-06 — selesai secara materi.** Deploy berjalan dan terverifikasi; kredensial
demo sudah diisi di README (commit `18f5769`, `786ecbb`). Tidak ada lagi yang
tertunda di repo ini.

**Diperbarui 2026-08-07 — F-07 terverifikasi terhadap backend sungguhan.**
Login akun demo learner → `uslo: 4`, satu kelas (*Belajar SQL Dasar*,
enrollment 1), kuis dapat dimulai (attempt 5, 3 soal), `breakdown` tak kosong.
Kelima kriteria F-07 terpenuhi. Kredensialnya tidak dicatat di repo.

Tiga asumsi kontrak ikut tertutup: `expires_at` memang **UTC**, rotasi refresh
token **berjalan**, dan **nol** `is_correct` di respons kuis. Satu asumsi
meleset — bentuk `breakdown`; kontrak sudah dikoreksi. Satu asumsi **masih
terbuka**: bentuk jawaban `multi_choice`, karena kuis demo hanya berisi soal
`single_choice`.

**Selesai: F-01…F-16.** Tidak ada task yang tersisa.

Data uji F-13 yang tertinggal, berawalan `[uji F-13]`: dua soal (**tidak dapat
dihapus**, backend tidak menyediakan endpointnya) dan satu kuis (dapat dihapus
lewat `DELETE /quiz/delete_quiz`). Tahap D **tidak** menambah data baru — hanya
menukar versi terpasang lalu mengembalikannya.

**Diperbarui 2026-08-07 — sinkronisasi T-63/T-64/T-65, dan satu keputusan.**
Empat endpoint daftar untuk penyusun kini tersedia: `GET /program_version`
(beramplop, paginasi), `GET /program_version/{id}/curriculum` (tanpa amplop,
memuat `configured` per konten), `GET /question/list` dan `GET /quiz/list`
(keduanya beramplop, paginasi). Seluruhnya dibaca dari kode backend, **belum**
dari respons hidup.

**Keputusan — alur penyusun admin-only.** Titik masuk rantai itu,
`GET /api/v1/program_version`, digerbangi `CATALOG_PROGRAM_READ`, dan izin itu
hanya dimiliki `Role.ADMIN`. Instruktur memegang `QUIZ_WRITE` dan
`CONTENT_ITEM_WRITE` — ia boleh menulis — tetapi tanpa `program_version_id` ia
juga tidak dapat mencapai `/program_version/{id}/curriculum` untuk menemukan
`content_item_id`. Ia boleh menulis, tetapi tidak dapat menemukan apa pun untuk
ditulisi. Diterima sebagai batasan prototipe alih-alih diminta diubah di
backend; F-16 mengoreksi navigasinya.

Satu catatan tentang gerbang T-64: izinnya `CONTENT_ITEM_READ`, yang **juga
dimiliki Learner**. Backend menutupnya dengan membalas `404` (bukan `403`) untuk
program version berstatus `draft` bagi pemanggil tanpa `CONTENT_ITEM_WRITE`,
sehingga peserta didik tidak dapat mengenumerasi kurikulum yang belum dirilis.

**Diperbarui 2026-08-07 — asumsi terakhir sudah diuji, dan hasilnya negatif.**
Setelah soal `multi_choice` ditambahkan ke seed, bentuk kawat yang dipakai klien
(Opsi A — entri berulang) terbukti membuat backend membalas `500`. Ini **cacat
backend yang menunggu keputusan**, bukan sesuatu yang diakali di klien. Rincian
di tabel temuan di bawah.

Aplikasi ter-deploy sudah diverifikasi (`superstaff-assessment-fe-production.up.railway.app`):
penjagaan rute, cookie `Secure; HttpOnly`, Server Action **berjalan tanpa perlu**
`SERVER_ACTIONS_ALLOWED_ORIGINS`, dan verifikasi publik tanpa cookie. Akun demo
kini **lulus** (skor akhir 70), sehingga klaim sertifikat dapat didemokan.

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
| F-12 | 2026-08-07 | 4/4 terpenuhi | Peran dari `/auth/me`, **tidak** disimpan di cookie. Enam nilai `uslo` diuji; jalur learner ke backend sungguhan, lima peran lain lewat stub karena hanya akun learner tersedia. Diukur: 1 panggilan `/auth/me` per halaman. Lihat `impl/F-12.md`. |
| F-16 | 2026-08-07 | 4/4 terpenuhi | Alur penyusun jadi Admin-saja. `canAuthor` → `canReachAuthoring` — Instruktur boleh menulis tetapi tidak dapat menemukan `program_version_id`. Premisnya diverifikasi: tiga endpoint penyusun membalas `403` dengan akun learner. Lihat `impl/F-16.md`. |
| F-13 | 2026-08-11 | 3/3 terpenuhi | Empat tahap. Rantai penyusunan tersambung ujung ke ujung tanpa id diketik. Kunci jawaban: chunk ber-`is_correct` tetap 2, keduanya milik form soal tahap B dan tak satu pun dimuat halaman learner. Tahap D memverifikasi `409` "Use PUT to swap versions" dan bahwa `PUT` mempertahankan pengaturan; jalur sukses `POST` **belum teramati** — data demo tidak punya konten kuis yang belum terpasang. Lihat `impl/F-13.md`. |
| F-14 | 2026-08-11 | 4/4 terpenuhi | Kontrak dibaca dari `/openapi.json` lalu dikonfirmasi ke respons hidup — OpenAPI mendeklarasikan seluruh responsnya `{}`. Nol aritmetika bobot di klien; ringkasan datang dari backend. Empat penolakan terverifikasi, termasuk `SUM(weight) <= 100` lewat UI. Hapus-buat-ulang komponen diuji dan **dipulihkan**; nilai learner demo tetap 70/lulus. Lihat `impl/F-14.md`. |
| F-15 | 2026-08-07 | 3/3 terpenuhi | Proxy tidak lagi me-refresh pada `/api/auth/*`. Diuji terhadap backend sungguhan dengan pembanding di jendela kedaluwarsa yang sama: `/classes` tetap dirotasi, keluar tidak. Sekalian menutup cacat sejenis pada `/api/auth/refresh`. Lihat `impl/F-15.md`. |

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
| `POST /quiz_attempt/submit` — `multi_choice` | Entri jawaban hanya mendefinisikan `selected_option_id` **tunggal** | ❌ **TERUJI 2026-08-07: entri berulang membuat backend `500 Internal server error`.** Opsi A **salah** | **Cacat backend, bukan klien.** Diuji pada soal qv12 (*"perintah DDL, pilih dua"*): dua entri ber-`question_version_id` sama → `500`; satu entri → diterima tetapi dinilai salah (75, bukan 100). Tidak ada bentuk yang diketahui untuk menjawab `multi_choice` dengan benar. **Menunggu keputusan backend** — tidak diakali di klien |
| `POST /quiz_attempt/submit` — bentuk jamak | — | `{ "selected_option_ids": [29,30] }` **lolos validasi skema**, tetapi itu tidak membuktikan apa pun: Pydantic mengabaikan medan tak dikenal secara bawaan, sehingga entri itu kemungkinan terbaca sebagai "tidak menjawab" | Perlu dipastikan dari kode handler, bukan dari percobaan — hasilnya ambigu karena soal yang tidak dijawab juga menghasilkan skor penuh (lihat baris berikut) |
| `POST /quiz_attempt/submit` — penilaian | Tidak disebut | **Soal yang tidak dijawab dikeluarkan dari penyebut.** 3 dari 4 soal dijawab benar + qv12 dilewati → **100**. Tiga yang sama + qv12 dijawab keliru → **75** | **Melewati soal memberi skor lebih tinggi daripada mencoba dan salah.** Insentif terbalik. Temuan backend; klien tidak menyembunyikan maupun mengoreksinya |
| Galat `403` pada endpoint penyusun | `detail` berupa string atau array (T-11) | **`detail` berupa objek**: `{"message":"Access Denied","code":40300}` | Bentuk ketiga. `extractDetail` menanganinya dengan jatuh ke medan `message`, jadi layar tetap terbaca. Bila suatu saat `detail.message` lebih spesifik daripada `message`, yang lebih baik akan terlewat |
| `POST /auth/login` — pembatasan laju | Tidak disebut | **`429 "Too many attempts. Try again later."`** setelah beberapa login berulang | Ditemukan saat F-12. Pesan ditampilkan apa adanya; tidak ada penanganan khusus di klien. Perlu dicatat di kontrak agar tidak mengejutkan |
| `POST /quiz_attempt/submit` — pemilihan attempt | Tidak disebut | Komponen nilai memakai **attempt terbaik**, bukan terakhir: attempt 1 (100) tetap dipakai meski attempt 2 menghasilkan 75 | Sekadar catatan; tidak berdampak pada klien |
| `POST /quiz_attempt/start` | Memuat `attempt_no`, tidak memuat `max_attempts` | Sesuai kontrak — **tetapi `max_attempts` ada di `GET /content_sidecar`** (teramati: 3), bersama `time_limit_sec` dan `pass_score` | Datanya ternyata tersedia, hanya di endpoint lain. Halaman kuis F-03 dapat menampilkan sisa jatah tanpa perubahan backend. Saran, bukan blokir |
| `GET /content_sidecar` | OpenAPI tidak mendeklarasikan bentuk respons (`{}`) | Bentuk per `kind` diamati 2026-08-07 dan dicatat di `api-contract.md`; `live_session` **belum teramati** | Ditangani penampil bercadangan — bentuk tak dikenal tetap terender utuh |
| `GET /content_sidecar` | — | **Tidak menerima `enrollment_id`** | Secara struktural tidak dapat menerapkan prasyarat per learner. Apakah ia membatasi keanggotaan enrollment **belum dapat diuji**: basis data demo hanya memuat konten 1–3 dari satu program. **Pertanyaan untuk backend**, tidak ditambal di klien |
| `GET /final_grade` — bentuk `breakdown` | F-08 mencatat `component_score`, `weight` pecahan, tanpa `computed` — dari deskripsi `grading_engine.py` | **Respons hidup 2026-08-07:** medan skor bernama **`score`** dan dapat `null`; `weight` berupa **70/30**; ada medan **`computed`** | ✅ Kontrak dikoreksi ke bentuk teramati. Klien menerima kedua nama medan skor. **Perbedaan ini perlu dipastikan di sisi backend** — apakah `grading_engine.py` memang memakai nama lain saat serialisasi |
| `GET /final_grade` — arti `computed` | Tidak disebut | Boolean, muncul di tiap komponen | Ditampilkan mentah tanpa tafsir. Perlu didokumentasikan backend |
| `GET /final_grade` | Tidak ada penanda kelayakan klaim | Sesuai kontrak | Frontend tidak dapat memberi tahu learner sebelum ia mencoba klaim, karena izin `CERTIFICATE_SELF_SERVICE` tidak terlihat. Saran: tambahkan `can_claim_certificate` |
| `POST /certificate/claim` | Kode galat klaim ganda tidak disebut | Belum diuji ke backend sungguhan | Pesan apa pun ditampilkan apa adanya; tidak ada pencocokan kode galat di klien |
| `POST` / `PUT /content_quiz` — mengubah pengaturan | Tidak disebut (endpointnya belum ada di kontrak sampai F-13 tahap D) | **Tidak ada jalur untuk mengubah pengaturan kuis yang sudah terpasang.** `POST` menolak `409`; `PUT` hanya menerima `content_item_id` + `quiz_version_id` dan mengabaikan sisanya — diverifikasi dengan menukar versi bolak-balik lalu membaca ulang `/content_sidecar`: `time_limit_sec`, `pass_score`, `max_attempts` tidak berubah | `time_limit_sec`, `pass_score`, `max_attempts`, dan `shuffle_questions` praktis permanen sejak pemasangan pertama. **Pertanyaan untuk backend** — apakah memang disengaja. Tidak diakali di klien |
| `GET /final_grade` — cakupan pemanggil | Tidak disebut | **Learner hanya boleh membaca enrollment-nya sendiri** (`403 "Not your enrollment."`); enrollment tanpa nilai tersimpan dibalas `404 "No grade has been computed yet for this enrollment."` — pesan yang **sama** dipakai untuk enrollment yang tidak ada | Tidak dapat dibedakan dari luar, dan memang tidak perlu. Dicatat karena sempat terbaca seperti kerusakan saat diprobe dengan `enrollment_id` yang salah |
| `GET /final_grade` — medan tambahan | Tidak disebut | Memuat `computed_at` dan `stale` | Belum dirender di mana pun. `stale` berpotensi berguna setelah skema penilaian diubah lewat F-14 |
| `POST /content_quiz` — respons sukses | Tidak disebut | **Belum teramati.** Satu-satunya content item `kind: quiz` di data demo (#8) sudah terpasang, sehingga jalur ini selalu `409` | Klien tidak membaca badan responsnya sama sekali (`callApi<unknown>`), jadi tidak ada yang bergantung pada bentuknya. `422` versi belum terbit dan `404` konten bukan kuis juga belum teramati — ketiganya tercatat di `api-contract.md` bagian F |
