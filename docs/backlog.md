# Backlog Prototipe Frontend

Total 11 task, ± 19 jam. F-01…F-06 dikerjakan berurutan; F-07…F-11 lahir dari refaktor
backend 2026-08-07 dan tercatat di bagian terpisah di bawah.

Kontrak API ada di `docs/api-contract.md`. Kode `H12`, `H5`, `M11`, `C3` merujuk
temuan audit backend; penjelasannya ada di kolom **Kenapa** masing-masing task.

| Task | Isi | Prioritas | Jam |
|---|---|---|---|
| F-01 | Scaffold, klien API, autentikasi | Kritis | 3,5 |
| F-02 | Kelas saya & kurikulum | Kritis | 2,5 |
| F-03 | Pengerjaan kuis | Kritis | 3 |
| F-04 | Nilai akhir & klaim sertifikat | Kritis | 2 |
| F-05 | Verifikasi sertifikat publik | Tinggi | 1 |
| F-06 | Deploy & akun demo | Kritis | 1,5 |

---

## F-01 — Scaffold Next.js, klien API, dan autentikasi

- **Deskripsi:** Scaffold Next.js. Klien API yang menangani dua bentuk respons
  (beramplop dan tanpa amplop — lihat tabel di `docs/api-contract.md`). Route
  handler sebagai BFF tipis yang menyimpan access dan refresh token di cookie
  `httpOnly` dan meneruskan permintaan ke backend. Penjagaan rute untuk halaman
  yang butuh login, dan refresh otomatis saat access token kedaluwarsa.
- **Kriteria terima:** Token tidak dapat dibaca JavaScript di klien; login
  mengarahkan ke daftar kelas; access token kedaluwarsa diperbarui otomatis tanpa
  memaksa login ulang; rotasi refresh token ditangani (nilai lama tidak dipakai lagi).
- **Kenapa:** H12 — pada frontend lama token disimpan di `localStorage`, sehingga
  satu celah XSS berarti pengambilalihan akun. Mengulanginya di prototipe ini akan
  terbaca sebagai inkonsistensi terhadap audit yang kamu tulis sendiri.
- **Prioritas:** Kritis · **Estimasi:** 3.5 jam
- **Status:** Belum mulai

## F-02 — Halaman kelas saya & kurikulum

- **Deskripsi:** Daftar kelas dari `GET /enrollment/mine`. Pilih satu kelas, lalu
  tampilkan pohon modul dan konten dari `GET /enrollment/{id}/curriculum`. Status
  gembok tiap konten dari `GET /content_item/{id}/lock_status`.
- **Kriteria terima:** Learner hanya melihat kelasnya sendiri; modul dan konten
  terurut sesuai `position`; konten yang prasyaratnya belum terpenuhi tampil
  terkunci beserta daftar prasyaratnya, dan tidak dapat dibuka.
- **Kenapa:** Dua endpoint ini (T-61, T-62 di backend) dibuat khusus karena
  `enrollment_id` dan `content_item_id` sebelumnya hanya pernah menjadi input,
  tidak pernah dikembalikan endpoint mana pun — sehingga alur ini mustahil
  dinavigasi tanpa ID hardcoded.
- **Prioritas:** Kritis · **Estimasi:** 2.5 jam
- **Status:** Belum mulai

## F-03 — Halaman pengerjaan kuis

- **Deskripsi:** `POST /quiz_attempt/start` menghasilkan soal, pilihan jawaban,
  dan `expires_at`. Tampilkan hitung mundur yang dihitung dari `expires_at` milik
  server. Kirim jawaban lewat `POST /quiz_attempt/submit`.
- **Kriteria terima:** Hitung mundur bersumber `expires_at`, bukan waktu klien
  saat halaman dibuka; pengumpulan setelah lewat waktu ditolak backend dan
  pesannya ditampilkan apa adanya; tidak ada penilaian apa pun di sisi klien.
- **Kenapa:** H5 dan H11 — dulu aturan kuis (batas waktu, batas pengulangan) hanya
  ditegakkan di klien, sehingga bisa dimatikan lewat devtools. Timer di sini
  sengaja tetap ada demi kenyamanan, tetapi **bukan** ia yang menentukan.
  Cara mendemokannya: matikan timer lewat devtools, kirim jawaban, tetap ditolak.
  C3 — kunci jawaban memang tidak pernah dikirim backend; jangan menambahkannya.
- **Prioritas:** Kritis · **Estimasi:** 3 jam
- **Status:** Belum mulai

## F-04 — Halaman nilai akhir & klaim sertifikat

- **Deskripsi:** `GET /final_grade?enrollment_id=` menampilkan nilai beserta
  rincian per komponen dari `breakdown`. Bila memenuhi syarat, tombol klaim
  memanggil `POST /certificate/claim` dan menampilkan `serial` hasilnya.
- **Kriteria terima:** Rincian per komponen terlihat, bukan hanya nilai akhir;
  klaim ganda ditolak backend dan pesannya ditampilkan; `serial` tampil dan dapat
  disalin untuk dipakai di halaman verifikasi.
- **Kenapa:** `breakdown` adalah alasan nilai dapat ditelusuri dan disengketakan.
  Menampilkan angka akhir saja membuang justru bagian yang membedakannya dari
  sistem lama.
- **Prioritas:** Kritis · **Estimasi:** 2 jam
- **Status:** Belum mulai

## F-05 — Halaman verifikasi sertifikat publik

- **Deskripsi:** Halaman tanpa autentikasi yang menerima `serial` dan memanggil
  `GET /certificate/verify`.
- **Kriteria terima:** Dapat dibuka tanpa login; `serial` tidak valid memberi
  pesan yang jelas; halaman tidak menampilkan data di luar yang dikembalikan
  backend.
- **Kenapa:** M11 — endpoint sertifikat publik yang lama membuka data pribadi dan
  `cert_id`-nya mudah ditebak. Yang baru memakai `serial` acak dan respons
  diminimalkan. Ini juga demo termurah dan paling berkesan: buka di jendela
  penyamaran, tempel serial, terverifikasi tanpa autentikasi apa pun.
- **Prioritas:** Tinggi · **Estimasi:** 1 jam
- **Status:** Belum mulai

## F-06 — Deploy & akun demo

- **Deskripsi:** Deploy frontend. Minta origin-nya ditambahkan ke
  `CORS_ALLOWED_ORIGINS` di backend. Tuliskan kredensial akun demo di README.
- **Kriteria terima:** Alur dari login hingga verifikasi sertifikat berjalan pada
  lingkungan ter-deploy; penilai dapat masuk tanpa perlu bertanya kredensial.
- **Kenapa:** Backend memakai allowlist CORS deny-by-default (T-10/H6), jadi
  origin frontend harus didaftarkan eksplisit atau seluruh permintaan gagal.
  Menambahkannya adalah perubahan di repo backend — minta, jangan kerjakan sendiri.
- **Prioritas:** Kritis · **Estimasi:** 1.5 jam
- **Status:** Belum mulai

---

# Tambahan setelah refaktor backend 2026-08-07

Ditambahkan 2026-08-07 setelah membandingkan sembilan commit backend yang terbit
sesudah F-05 (`16eb51f` … `06e6ac0`) dengan permukaan API yang dikonsumsi repo ini.

**Kabar baiknya: tidak ada yang rusak.** ADR-011 keranjang A menandai sepuluh
rute skema lama sebagai `deprecated`, dan **nol** di antaranya dipakai frontend
ini — seluruh sepuluh pemanggil backend menuju endpoint skema baru. Sepuluh rute
itu (`/student/final_grade`, `/student/quiz_submission_insert`,
`/student/assignment_submission_insert`, `/student/live_attendance/clock_in`
dan `/clock_out`, `/program/get_student_final_grade`,
`/certificate/claim_certificate_participant` beserta varian `_adm`, dan
`/certificate/get_certificate_participant_public`) hanya ditandai, belum dihapus.

Yang berubah adalah **permukaan autentikasi** (`454ed1f` memindahkan
login/me/refresh/logout dari `User`+`UserLogin` ke `users`+`user_roles`+
`user_sessions`), dan itu menyentuh asumsi F-01 dan F-06. Lima task berikut
lahir dari sana.

| Task | Isi | Prioritas | Jam |
|---|---|---|---|
| F-07 | Akun demo di skema baru + baris `user_roles` | Kritis | 0,5 |
| F-08 | Selaraskan kontrak API pasca-refaktor auth | Kritis | 1 |
| F-09 | Keluar mencabut sesi di backend | Tinggi | 1 |
| F-10 | Halaman detail konten non-kuis lewat `/content_sidecar` | Sedang | 2 |
| F-11 | Rincian nilai sebagai tabel komponen | Rendah | 1 |

---

## F-07 — Akun demo di skema baru & baris `user_roles`

- **Deskripsi:** Akun demo untuk F-06 harus dibuat lewat
  `scripts/seed_test_accounts.py` (identitas + peran) dan datanya lewat
  `scripts/seed_demo_program.py` (grading scheme, bank soal, kuis terpasang di
  content item). Verifikasi login menghasilkan `uslo: 4`, lalu telusuri
  `/enrollment/mine` → `/curriculum` → `/quiz_attempt/start` → `/final_grade`.
- **Kriteria terima:** Login akun demo berhasil; `uslo` bernilai 4, bukan 0;
  `/enrollment/mine` membalas 200 dan berisi minimal satu kelas; kuis di
  kurikulum benar-benar dapat dimulai (bukan *"Quiz configuration not found"*);
  `/final_grade` mengembalikan `breakdown` tak kosong.
- **Kenapa:** Dua hal berubah sekaligus di `454ed1f`. Pertama, login kini membaca
  tabel `users`/`user_profiles` — akun mana pun yang hanya ada di tabel `User`
  skema lama **tidak dapat masuk sama sekali**. Kedua, dan ini yang menipu:
  `uslo` sekarang diambil dari tabel `user_roles`, dan bernilai **0** bila
  pengguna tidak punya baris di sana. Akun tanpa peran tetap **berhasil login**,
  lalu ditolak `403` oleh `require_known_role()` di setiap endpoint learner —
  gejalanya terbaca seperti frontend yang rusak, padahal datanya yang kurang.
  Ini persis nasib 500 akun hasil seed T-27, yang dibuat tanpa satu pun baris
  `user_roles`. Sebelum migrasi 0015, kuis juga hanya dinilai bila judulnya
  berawalan "Post"; sekarang syaratnya adalah baris `grading_components` yang
  menunjuknya — tanpa `seed_demo_program.py`, `/final_grade` selalu 404.
- **Prioritas:** Kritis · **Estimasi:** 0.5 jam · **Blokir:** F-06
- **Status:** Belum mulai

## F-08 — Selaraskan kontrak API pasca-refaktor auth

- **Deskripsi:** Perbarui `docs/api-contract.md`, `src/lib/api/types.ts`, dan
  `src/lib/api/endpoints.ts` mengikuti bentuk respons auth yang sekarang. Tutup
  baris-baris "belum diverifikasi" di `docs/PROGRESS.md` yang kini sudah terjawab
  dari kode backend.
- **Kriteria terima:** Enam butir berikut tercermin di kontrak dan tipe:
  1. `GET /auth/me` **tidak lagi mengembalikan `refresh_token`** — sengaja
     dihapus; `user_sessions` hanya menyimpan hash-nya.
  2. `GET /auth/me` kini dapat membalas **`401 Session no longer active`** meski
     access token-nya masih sah, bila sesi refresh sudah dicabut atau
     kedaluwarsa.
  3. `uslo` adalah nilai `Role` skema baru dari `user_roles`, **bukan**
     `User.user_role` lama, dan **0** bila pengguna tanpa peran. `ROLE_LEARNER
     = 4` tetap benar; `0` adalah nilai baru yang perlu ditangani.
  4. `defpassword` **selalu 0** — pemicunya tidak mungkin ada di skema baru.
  5. `person` dirangkai dari `first_name` + `last_name`, jadi dapat berupa
     **string kosong** bila profil belum terisi.
  6. `POST /auth/refresh_token` **terverifikasi**: beramplop, dan `data` memuat
     `refresh_token` baru hasil rotasi. Dua baris "belum diverifikasi" di
     `docs/PROGRESS.md` dapat ditutup, dan `refresh_token?` di `RefreshData`
     boleh dijadikan wajib.
  Selain itu: `endpoints.me()` tidak dipakai satu berkas pun — hapus, atau
  pakai untuk memvalidasi sesi setelah login.
- **Kenapa:** Kontrak ini "satu-satunya acuan" (CLAUDE.md) karena kode backend
  tidak ada di repo ini. Acuan yang meleset dari backend lebih berbahaya
  daripada tidak ada acuan: butir 2 dan 3 keduanya bermanifestasi sebagai
  penolakan yang tampak seperti bug frontend. Tidak ada kode berjalan yang rusak
  hari ini — `uslo` hanya diteruskan, `/auth/me` tidak dipanggil — tapi keduanya
  ranjau bagi orang berikutnya.
- **Prioritas:** Kritis · **Estimasi:** 1 jam
- **Status:** Belum mulai

## F-09 — Keluar mencabut sesi di backend

- **Deskripsi:** `POST /api/auth/logout` saat ini hanya menghapus cookie. Panggil
  juga `POST /api/v1/auth/logout` dengan refresh token dari sesi sebelum cookie
  dihapus. Kegagalan backend tidak boleh menghalangi keluar — cookie tetap
  dihapus, galatnya dicatat.
- **Kriteria terima:** Setelah keluar, refresh token yang sama ditolak
  `400 Refresh token not found` bila dicoba lagi; cookie tetap terhapus meski
  panggilan backend gagal; keluar tetap hanya menerima POST.
- **Kenapa:** Sekarang refresh token yang "sudah keluar" tetap hidup di
  `user_sessions` sampai kedaluwarsa sendiri — `maxAge` cookie 7 hari, dan baris
  sesinya lebih panjang lagi. Menghapus cookie hanya melupakan token, tidak
  mematikannya. Sebelum `454ed1f` ini setara saja karena tidak ada jalur cabut
  yang benar; sekarang backend menyediakannya, lengkap dengan `revoked_at`
  sebagai jejak audit — dan `auth_me` sudah menegakkan pencabutan itu. Repo ini
  berdiri di atas klaim "token ditangani benar" (H12); membiarkan sesi hidup
  setelah keluar adalah lubang di klaim yang sama.
- **Prioritas:** Tinggi · **Estimasi:** 1 jam
- **Status:** Belum mulai

## F-10 — Halaman detail konten non-kuis lewat `/content_sidecar`

- **Deskripsi:** Pohon kurikulum menampilkan empat `kind`, tetapi hanya `quiz`
  yang punya tujuan. Endpoint baru `GET /api/v1/content_sidecar?content_item_id=`
  (T-18) mengembalikan sidecar untuk keempatnya. Buat halaman detail baca-saja
  untuk `lesson`, `assignment`, dan `live_session`.
- **Kriteria terima:** Konten `lesson`/`assignment`/`live_session` yang tidak
  terkunci dapat dibuka dan menampilkan isi sidecar-nya; `configured: false`
  ditampilkan sebagai "belum dikonfigurasi", **berbeda** dari 404 dan berbeda
  dari galat; konten terkunci tetap tanpa tautan seperti di F-02.
- **Kenapa:** Endpoint ini baru ada sejak `58b811f` — sebelumnya nol dari empat
  sidecar punya jalur baca, jadi F-02 memang tidak bisa berbuat lain selain
  menampilkan judul. Izinnya `CONTENT_ITEM_READ`, yang **dimiliki `Role.LEARNER`**,
  jadi tidak perlu peran tambahan. Catatan: `GET /api/v1/grading_scheme` bergerbang
  `GRADING_SCHEME_MANAGE` dan **tidak** dimiliki learner — jangan pakai itu untuk
  memperkaya tampilan learner.
- **Prioritas:** Sedang · **Estimasi:** 2 jam
- **Status:** Belum mulai

## F-11 — Rincian nilai sebagai tabel komponen

- **Deskripsi:** Bentuk `breakdown` sudah diketahui dari `app/service/grading_engine.py`:
  **array** objek berisi `label`, `source_kind`, `weight`, `content_item_ids`,
  `component_score`, dan `weighted_score`. Tambahkan penampil tabel untuk bentuk
  ini, dengan penampil generik yang ada sekarang sebagai jalur cadangan bila
  bentuknya tidak cocok.
- **Kriteria terima:** Tiap komponen tampil satu baris dengan bobot, skor
  komponen, dan skor terbobot; `source_kind: null` (komponen menunjuk konten
  yang tak dapat dinilai) ditampilkan jelas, bukan sebagai baris kosong;
  bentuk tak dikenal jatuh ke penampil generik tanpa galat; **tidak ada
  penjumlahan ulang di klien** — aturan F-04 tetap berlaku.
- **Kenapa:** Bukan perbaikan yang mendesak — penampil generik F-04 sudah
  menampilkan seluruh isinya, dan itu memang rancangannya saat bentuknya belum
  diketahui. Sekarang bentuknya diketahui, dan tabel membuat bobot per komponen
  dapat dibaca sekilas — yang justru merupakan alasan `breakdown` ditampilkan.
  Satu hal yang perlu disebut di layar: `weighted_score` kini selalu merujuk
  **satu** content item per komponen (migrasi 0015), jadi `content_item_ids`
  praktis selalu berisi satu elemen.
- **Prioritas:** Rendah · **Estimasi:** 1 jam
- **Status:** Belum mulai
