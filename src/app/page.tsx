import { redirect } from "next/navigation";

import { readSession } from "@/lib/auth/session-store";
import { ROUTES } from "@/lib/routes";

export default async function HomePage() {
  const session = await readSession();
  redirect(session ? ROUTES.classes : ROUTES.login);
}
