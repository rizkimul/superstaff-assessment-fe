import Link from "next/link";

import { ROUTES } from "@/lib/routes";

import { QuestionForm } from "../question-form";

export default function NewQuestionPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href={ROUTES.manageQuestions} className="text-sm text-slate-600 underline">
          ← Kembali ke bank soal
        </Link>
        <h1 className="text-xl font-semibold">Soal baru</h1>
      </div>

      <QuestionForm />
    </div>
  );
}
