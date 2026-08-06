# Progres Eksekusi

Diperbarui setelah setiap task selesai. Berkas ini yang menentukan task
berikutnya, sehingga sesi baru dapat melanjutkan tanpa konteks percakapan lama.

## Task berikutnya

F-06 — Deploy & akun demo

## Selesai

| Task | Tanggal | Kriteria terima | Catatan |
|---|---|---|---|
| F-01 | 2026-08-06 | 4/4 terpenuhi | Diverifikasi terhadap backend tiruan, belum terhadap backend sungguhan. Konvensi `middleware.ts` menjadi `proxy.ts` di Next 16. Lihat `impl/F-01.md`. |
| F-02 | 2026-08-06 | 3/3 terpenuhi | Sama: backend tiruan, belum backend sungguhan. Kriteria "konten terkunci tidak dapat dibuka" baru terpenuhi secara pasif — belum ada konten yang dapat diklik sampai F-03. Lihat `impl/F-02.md`. |
| F-03 | 2026-08-06 | 3/3 terpenuhi | Diuji dengan `TZ=Asia/Jakarta` untuk membuktikan penanganan zona waktu. Catatan pasif F-02 kini tertutup: kuis terkunci dirender tanpa `href`, dan `start` langsung pun ditolak backend. Bentuk jawaban `multi_choice` **belum diverifikasi**. Lihat `impl/F-03.md`. |
| F-04 | 2026-08-06 | 3/3 terpenuhi | `breakdown` dirender penampil generik — diuji pada tiga bentuk berbeda (datar, bersarang, array) tanpa perubahan kode, karena bentuk sebenarnya belum diketahui. Tombol klaim sengaja selalu aktif. Lihat `impl/F-04.md`. |
| F-05 | 2026-08-06 | 3/3 terpenuhi | Diuji tanpa cookie sama sekali; backend menerima permintaan dengan `auth-header=null`. Halaman berfungsi penuh tanpa JavaScript. Sekalian mengoreksi klaim "nol JavaScript" yang keliru di F-02 dan F-04. Lihat `impl/F-05.md`. |

## Butuh keputusan

### F-01 — `API_BASE_URL` belum diisi

Konteks: `.env.local` belum ada dan tidak dapat dibuat dari sisi saya (pola
berkas rahasia). Tanpa itu aplikasi tidak dapat dijalankan terhadap backend
sungguhan.
Opsi: (a) Rizki mengisi `API_BASE_URL` di `.env.local`; (b) menunda sampai F-06.
Rekomendasi: (a) — integrasi sungguhan sebaiknya diverifikasi sejak F-02,
bukan menumpuk di akhir.

### F-06 — CORS mungkin tidak diperlukan

Konteks: seluruh permintaan ke backend bersifat server→server melalui BFF,
sehingga browser tidak pernah menjadi origin permintaan dan CORS tidak berlaku.
Opsi: (a) tetap minta origin didaftarkan sebagai jaring pengaman; (b) lewati.
Rekomendasi: putuskan saat F-06, setelah terlihat apakah ada permintaan dari
browser yang tersisa.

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
| `POST /auth/refresh_token` | Terdaftar di bagian Autentikasi dengan `response.data`, tetapi tidak ada di tabel amplop | Belum diuji ke backend sungguhan | Diperlakukan **beramplop**, konsisten dengan endpoint auth lain. Bila keliru, ubah `envelope` di `src/lib/api/endpoints.ts` |
| `POST /auth/refresh_token` | Respons `{access_token, expired_at}` — apakah memuat `refresh_token` baru belum dipastikan | Belum diuji ke backend sungguhan | Ditangani dua-duanya: yang baru dipakai bila ada, yang lama dipertahankan bila tidak. Perlu dicek saat F-03 |
| `GET /enrollment/{id}/curriculum` | Respons hanya modul dan konten | Sesuai kontrak — tetapi tidak memuat judul program/cohort | Halaman kurikulum terpaksa menampilkan `enrollment #12` alih-alih nama kelas. Tidak diakali di klien: mencarinya lewat `/enrollment/mine` tidak andal karena berpaginasi. Saran perbaikan backend, bukan blokir |
| `GET /content_item/{id}/lock_status` | Contoh kontrak hanya kasus terkunci | Belum diuji ke backend sungguhan | Belum pasti apakah konten tanpa prasyarat mengirim `missing_prerequisites: []` atau menghilangkan fieldnya. Kode menangani keduanya |
| `POST /quiz_attempt/start` | `expires_at: "2026-08-06T10:15:00"` — tanpa `Z`, tanpa offset | Belum diuji ke backend sungguhan | **Diasumsikan UTC.** Bila backend memaksudkan waktu lokal, hitung mundur meleset 7 jam. Koreksinya satu baris di `src/lib/datetime.ts`. Saran: cantumkan zona waktu di responsnya |
| `POST /quiz_attempt/submit` | Entri jawaban hanya mendefinisikan `selected_option_id` **tunggal** | Belum diuji ke backend sungguhan | Tidak ada bentuk untuk `multi_choice`. Dikirim sebagai **entri berulang** dengan `question_version_id` sama (Opsi A). Bila backend tidak menggabungkannya, jawaban akan salah dihitung **tanpa galat yang terlihat** — wajib dicek pertama saat integrasi |
| `POST /quiz_attempt/start` | Memuat `attempt_no`, tidak memuat `max_attempts` | Sesuai kontrak | Layar tidak dapat menampilkan sisa jatah percobaan. Saran perbaikan backend |
| `GET /final_grade` | `breakdown` ditulis harfiah `{ ... }` | Belum diuji ke backend sungguhan | Ditangani penampil generik (datar/bersarang/array) plus JSON mentah, jadi tidak memblokir. Bentuk sebenarnya perlu dicatat di `api-contract.md` begitu terlihat |
| `GET /final_grade` | Tidak ada penanda kelayakan klaim | Sesuai kontrak | Frontend tidak dapat memberi tahu learner sebelum ia mencoba klaim, karena izin `CERTIFICATE_SELF_SERVICE` tidak terlihat. Saran: tambahkan `can_claim_certificate` |
| `POST /certificate/claim` | Kode galat klaim ganda tidak disebut | Belum diuji ke backend sungguhan | Pesan apa pun ditampilkan apa adanya; tidak ada pencocokan kode galat di klien |
