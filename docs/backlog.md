# Backlog Prototipe Frontend

Total 6 task, ± 13,5 jam. Kerjakan berurutan — tiap task bergantung pada sebelumnya.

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
