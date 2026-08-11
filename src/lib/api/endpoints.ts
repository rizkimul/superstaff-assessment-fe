/**
 * Cerminan tabel di `docs/api-contract.md`. Berkas inilah satu-satunya tempat
 * bentuk respons tiap endpoint dinyatakan.
 *
 * `envelope` ditulis eksplisit per endpoint dan tidak pernah disimpulkan dari
 * bentuk isi respons. Menebak akan bekerja hari ini lalu gagal diam-diam saat
 * sebuah endpoint kebetulan mengembalikan objek berproperti `data`.
 */

export type EndpointSpec = {
  /** Path relatif terhadap `API_BASE_URL`, sudah termasuk prefiks versi. */
  path: string;
  /** true = respons dibungkus `{data, meta, success, code, message}`. */
  envelope: boolean;
  /** true = wajib mengirim header `Authorization: Bearer`. */
  auth: boolean;
};

const V1 = "/api/v1";

export const endpoints = {
  // --- Autentikasi (skema lama, beramplop) ---
  login: (): EndpointSpec => ({
    path: `${V1}/auth/login`,
    envelope: true,
    auth: false,
  }),

  /**
   * Belum dikonsumsi berkas mana pun. Dipertahankan karena berkas ini adalah
   * cerminan kontrak, bukan daftar endpoint yang kebetulan dipanggil hari ini —
   * cerminan separuh lebih menyesatkan daripada entri yang menganggur.
   *
   * Bagi yang nanti memakainya: sejak `454ed1f`, endpoint ini dapat membalas
   * `401 Session no longer active` meski access token yang dikirim masih sah,
   * karena sesi refresh yang menaunginya bisa sudah dicabut. Responsnya juga
   * TIDAK memuat `refresh_token` — pakai `AuthUser`, bukan `LoginData`.
   */
  me: (): EndpointSpec => ({
    path: `${V1}/auth/me`,
    envelope: true,
    auth: true,
  }),

  // Memakai refresh token di badan permintaan, bukan access token di header.
  refreshToken: (): EndpointSpec => ({
    path: `${V1}/auth/refresh_token`,
    envelope: true,
    auth: false,
  }),

  /**
   * Mencabut sesi di `user_sessions`, beserta jejak `revoked_at`.
   *
   * Bentuknya dibaca dari OpenAPI backend, bukan ditebak: badan permintaan
   * `{ refresh_token }`, balasan **204 tanpa badan** — karena itu
   * `envelope: false`. Tidak ada persyaratan keamanan pada spesifikasinya, jadi
   * `auth: false`: refresh token di badan permintaan yang mengidentifikasi
   * sesi, dan mengirim access token ke endpoint yang tidak membutuhkannya
   * hanya menambah paparan tanpa alasan.
   */
  logout: (): EndpointSpec => ({
    path: `${V1}/auth/logout`,
    envelope: false,
    auth: false,
  }),

  // --- Alur learner (skema baru) ---
  // Satu-satunya endpoint skema baru yang tetap beramplop, dengan paginasi.
  enrollmentMine: (): EndpointSpec => ({
    path: `${V1}/enrollment/mine`,
    envelope: true,
    auth: true,
  }),

  curriculum: (enrollmentId: number): EndpointSpec => ({
    path: `${V1}/enrollment/${enrollmentId}/curriculum`,
    envelope: false,
    auth: true,
  }),

  lockStatus: (contentItemId: number): EndpointSpec => ({
    path: `${V1}/content_item/${contentItemId}/lock_status`,
    envelope: false,
    auth: true,
  }),

  /**
   * Sidecar konten — satu-satunya jalur baca untuk `lesson`, `assignment`, dan
   * `live_session`. Id dikirim sebagai query `content_item_id`, bukan di path.
   *
   * Respons `200` tanpa amplop; galat `404` justru berbentuk amplop dan memuat
   * `detail`, yang sudah ditangani `extractDetail`. Izinnya `CONTENT_ITEM_READ`,
   * dimiliki `Role.LEARNER`.
   */
  contentSidecar: (): EndpointSpec => ({
    path: `${V1}/content_sidecar`,
    envelope: false,
    auth: true,
  }),

  quizAttemptStart: (): EndpointSpec => ({
    path: `${V1}/quiz_attempt/start`,
    envelope: false,
    auth: true,
  }),

  quizAttemptSubmit: (): EndpointSpec => ({
    path: `${V1}/quiz_attempt/submit`,
    envelope: false,
    auth: true,
  }),

  finalGrade: (): EndpointSpec => ({
    path: `${V1}/final_grade`,
    envelope: false,
    auth: true,
  }),

  certificateClaim: (): EndpointSpec => ({
    path: `${V1}/certificate/claim`,
    envelope: false,
    auth: true,
  }),

  // --- Alur penyusun (F-13/F-14), semuanya bergerbang CATALOG_PROGRAM_READ
  //     yang hanya dimiliki Admin. Lihat `canReachAuthoring()`.

  /** Daftar program version — titik masuk seluruh rantai penyusunan. */
  programVersions: (): EndpointSpec => ({
    path: `${V1}/program_version`,
    envelope: true,
    auth: true,
  }),

  /**
   * Kurikulum sisi penyusun. Bentuknya sama dengan kurikulum learner, ditambah
   * `configured` per konten — diamati dari respons hidup 2026-08-07, karena
   * OpenAPI tidak mendeklarasikannya.
   */
  programVersionCurriculum: (programVersionId: number): EndpointSpec => ({
    path: `${V1}/program_version/${programVersionId}/curriculum`,
    envelope: false,
    auth: true,
  }),

  questionList: (): EndpointSpec => ({
    path: `${V1}/question/list`,
    envelope: true,
    auth: true,
  }),

  /**
   * Detail soal beserta seluruh versinya. `question_id` lewat query, bukan path.
   *
   * ⚠️ Respons ini **memuat kunci jawaban** (`options[].is_correct`). Ia hanya
   * boleh dikonsumsi dari `src/app/(app)/manage/**`; halaman learner memakai
   * `quizAttemptStart()`, yang memang tidak pernah mengirimkannya (C3).
   */
  questionDetail: (): EndpointSpec => ({
    path: `${V1}/question`,
    envelope: false,
    auth: true,
  }),

  /** `201` dengan soal + versi pertamanya, tanpa amplop. */
  questionCreate: (): EndpointSpec => ({
    path: `${V1}/question`,
    envelope: false,
    auth: true,
  }),

  /** `201`, bentuk sama dengan `questionCreate`. */
  questionVersionCreate: (): EndpointSpec => ({
    path: `${V1}/question/version`,
    envelope: false,
    auth: true,
  }),

  /**
   * `200` dengan `{question_id, question_version_id, published_at}`.
   * Menerbitkan versi yang sudah terbit dibalas `409` — ADR-003. Pesannya
   * ditampilkan apa adanya; tidak ada pemeriksaan tandingan di klien.
   */
  questionPublish: (): EndpointSpec => ({
    path: `${V1}/question/publish`,
    envelope: false,
    auth: true,
  }),

  quizList: (): EndpointSpec => ({
    path: `${V1}/quiz/list`,
    envelope: true,
    auth: true,
  }),

  /** `quiz_id` lewat query. Respons memuat versi beserta itemnya, tanpa amplop. */
  quizDetail: (): EndpointSpec => ({
    path: `${V1}/quiz`,
    envelope: false,
    auth: true,
  }),

  quizCreate: (): EndpointSpec => ({
    path: `${V1}/quiz`,
    envelope: false,
    auth: true,
  }),

  /**
   * Membuat versi baru. **Badan permintaannya kosong** dan `quiz_id` dikirim
   * lewat query — bentuk yang mudah salah tulis, jadi path-nya dibangun di sini
   * alih-alih diserahkan ke pemanggil.
   */
  quizVersionCreate: (quizId: number): EndpointSpec => ({
    path: `${V1}/quiz/version?quiz_id=${quizId}`,
    envelope: false,
    auth: true,
  }),

  quizItemAdd: (): EndpointSpec => ({
    path: `${V1}/quiz/item`,
    envelope: false,
    auth: true,
  }),

  /**
   * Menerbitkan versi kuis. Ditolak `422` bila salah satu soalnya belum terbit
   * (ADR-003) — pesannya menyebut berapa soal dan apa yang harus dilakukan.
   */
  quizPublish: (): EndpointSpec => ({
    path: `${V1}/quiz/publish`,
    envelope: false,
    auth: true,
  }),

  /**
   * Memasang versi kuis ke content item untuk **pertama kali**, beserta
   * pengaturannya (batas waktu, ambang lulus, jatah percobaan).
   *
   * `409` bila konten sudah punya kuis — **terverifikasi F-13 tahap D**, dan
   * pesannya menyebut jalur yang benar: *"Content item already has a quiz
   * attached. Use PUT to swap versions."*
   *
   * Respons suksesnya **belum pernah teramati**: satu-satunya content item
   * `kind: quiz` di data demo sudah terpasang. Lihat bagian E di
   * `docs/api-contract.md`.
   */
  contentQuizAttach: (): EndpointSpec => ({
    path: `${V1}/content_quiz`,
    envelope: false,
    auth: true,
  }),

  /**
   * Menukar versi kuis yang terpasang. Hanya `{content_item_id, quiz_version_id}` —
   * pengaturan lain dipertahankan backend, **diverifikasi F-13 tahap D** dengan
   * menukar bolak-balik lalu membaca ulang `/content_sidecar`.
   *
   * Konsekuensinya: begitu terpasang, batas waktu dan ambang lulus tidak dapat
   * diubah lewat jalur mana pun yang diketahui — `POST` menolak `409`, dan medan
   * itu diabaikan di sini. Tercatat sebagai pertanyaan backend di
   * `docs/PROGRESS.md`.
   */
  contentQuizSwap: (): EndpointSpec => ({
    path: `${V1}/content_quiz`,
    envelope: false,
    auth: true,
  }),

  /**
   * Skema penilaian sebuah program version (F-14). Izin `GRADING_SCHEME_MANAGE`,
   * Admin saja — **tidak** dimiliki Learner maupun Instruktur.
   *
   * Respons memuat `total_weight`, `remaining_weight`, dan `is_valid` yang sudah
   * dihitung backend; itulah sumber ringkasan bobot di layar.
   */
  gradingScheme: (): EndpointSpec => ({
    path: `${V1}/grading_scheme`,
    envelope: false,
    auth: true,
  }),

  /** `409` bila program version sudah punya skema — terverifikasi F-14. */
  gradingSchemeCreate: (): EndpointSpec => ({
    path: `${V1}/grading_scheme`,
    envelope: false,
    auth: true,
  }),

  /**
   * Tambah komponen. Ditolak `409` bila content item sudah dinilai komponen
   * lain, dan `422` bila kontennya tak menghasilkan skor (`lesson`) atau bobot
   * totalnya melewati 100 — ketiganya terverifikasi F-14.
   */
  gradingComponentCreate: (): EndpointSpec => ({
    path: `${V1}/grading_scheme/component`,
    envelope: false,
    auth: true,
  }),

  gradingComponentUpdate: (): EndpointSpec => ({
    path: `${V1}/grading_scheme/component`,
    envelope: false,
    auth: true,
  }),

  /** `component_id` lewat query, bukan badan — bentuknya sendiri di antara tetangganya. */
  gradingComponentDelete: (componentId: number): EndpointSpec => ({
    path: `${V1}/grading_scheme/component?component_id=${componentId}`,
    envelope: false,
    auth: true,
  }),

  // Sengaja tanpa autentikasi (F-05) — respons diminimalkan di backend (M11).
  certificateVerify: (): EndpointSpec => ({
    path: `${V1}/certificate/verify`,
    envelope: false,
    auth: false,
  }),
} as const;
