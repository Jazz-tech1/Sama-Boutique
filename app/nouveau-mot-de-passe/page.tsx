"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewPasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setValid(!!data.user);
      setReady(true);
    });
  }, [supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirm) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setDone(true);
    setTimeout(() => {
      router.push("/");
      router.refresh();
    }, 1500);
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F0FDF4] p-5">
      <div className="w-full max-w-sm rounded-3xl border border-[#064E3B]/10 bg-white p-7 shadow-sm">
        <h1 className="mb-6 text-xl font-bold text-[#14251E]">
          Nouveau mot de passe
        </h1>

        {!ready && <p className="text-sm text-gray-500">Vérification du lien...</p>}

        {ready && !valid && (
          <>
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              Ce lien est invalide ou a expiré. Demandez un nouveau lien.
            </p>
            <Link
              href="/login"
              className="block w-full rounded-xl bg-[#10B981] px-5 py-3 text-center text-sm font-semibold text-white"
            >
              Retour à la connexion
            </Link>
          </>
        )}

        {ready && valid && done && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            Mot de passe modifié. Redirection...
          </p>
        )}

        {ready && valid && !done && (
          <form onSubmit={handleSubmit}>
            {error && (
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="space-y-4">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nouveau mot de passe"
                required
                minLength={6}
                className={inputClass}
              />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirmer le mot de passe"
                required
                minLength={6}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full rounded-xl bg-[#10B981] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}