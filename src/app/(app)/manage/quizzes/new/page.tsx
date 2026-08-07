import Link from "next/link";

import { ROUTES } from "@/lib/routes";

import { QuizForm } from "./quiz-form";

export default function NewQuizPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href={ROUTES.manageQuizzes} className="text-sm text-slate-600 underline">
          ← Kembali ke daftar kuis
        </Link>
        <h1 className="text-xl font-semibold">Kuis baru</h1>
      </div>

      <QuizForm />
    </div>
  );
}
