import { NextResponse } from "next/server";

import { apiRequest } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { LoginData } from "@/lib/api/types";
import { roleHome } from "@/lib/auth/roles";
import { writeSession } from "@/lib/auth/session-store";

/**
 * BFF tipis untuk login.
 *
 * Browser mengirim kredensial ke sini, bukan ke backend. Handler ini yang
 * memanggil backend, lalu menyimpan pasangan token dalam cookie `httpOnly`.
 * Respons ke browser sengaja tidak memuat token apa pun — itulah inti H12:
 * satu celah XSS tidak lagi berarti pengambilalihan akun, karena tidak ada
 * yang bisa dibaca JavaScript.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Badan permintaan bukan JSON yang sah." }, { status: 400 });
  }

  const { email, password } = (payload ?? {}) as { email?: unknown; password?: unknown };

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return NextResponse.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });
  }

  try {
    const data = await apiRequest<LoginData>(endpoints.login(), {
      method: "POST",
      body: { email, password },
    });

    await writeSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expired_at: data.expired_at,
    });

    // Hanya identitas yang dikembalikan; token berhenti di server.
    //
    // `redirectTo` dihitung di sini karena respons login sudah memuat `uslo` —
    // menentukan tujuan di tempat lain akan menuntut satu panggilan `/auth/me`
    // tambahan untuk informasi yang baru saja ada di tangan.
    return NextResponse.json({
      user: { user_id: data.user_id, person: data.person, email: data.email, uslo: data.uslo },
      redirectTo: roleHome(data.uslo),
    });
  } catch (error) {
    // Pesan penolakan backend diteruskan apa adanya — itu bukti aturannya
    // ditegakkan server, bukan sesuatu yang perlu disamarkan.
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.detail }, { status: error.status });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menghubungi backend." },
      { status: 502 },
    );
  }
}
