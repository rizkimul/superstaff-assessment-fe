# Progres Eksekusi

Diperbarui setelah setiap task selesai. Berkas ini yang menentukan task
berikutnya, sehingga sesi baru dapat melanjutkan tanpa konteks percakapan lama.

## Task berikutnya

F-02 — Halaman kelas saya & kurikulum

## Selesai

| Task | Tanggal | Kriteria terima | Catatan |
|---|---|---|---|
| F-01 | 2026-08-06 | 4/4 terpenuhi | Diverifikasi terhadap backend tiruan, belum terhadap backend sungguhan. Konvensi `middleware.ts` menjadi `proxy.ts` di Next 16. Lihat `impl/F-01.md`. |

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
| `POST /auth/refresh_token` | Respons `{access_token, expired_at}` — apakah memuat `refresh_token` baru belum dipastikan | Belum diuji ke backend sungguhan | Ditangani dua-duanya: yang baru dipakai bila ada, yang lama dipertahankan bila tidak. Perlu dicek saat F-02 |
