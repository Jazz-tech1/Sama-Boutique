"use client";

import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "login" | "signup" | "reset";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setMessage("");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/nouveau-mot-de-passe`,
      });
      setLoading(false);

      if (error) {
        setError(error.message);
        return;
      }

      setMessage(
        "Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé. Pensez à vérifier vos spams."
      );
      return;
    }

    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/");
    router.refresh();
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F0FDF4] p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl border border-[#064E3B]/10 bg-white p-7 shadow-sm"
      >
        <h1 className="mb-6 text-xl font-bold text-[#14251E]">
          {mode === "login" && "Connexion"}
          {mode === "signup" && "Créer un compte"}
          {mode === "reset" && "Mot de passe oublié"}
        </h1>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {message && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <div className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className={inputClass}
          />

          {mode !== "reset" && (
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe"
              required
              minLength={6}
              className={inputClass}
            />
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-[#10B981] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {loading
            ? "Patientez..."
            : mode === "login"
            ? "Se connecter"
            : mode === "signup"
            ? "S'inscrire"
            : "Envoyer le lien"}
        </button>

        <div className="mt-4 space-y-2 text-center">
          {mode === "login" && (
            <>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="block w-full text-sm text-gray-500 hover:underline"
              >
                Mot de passe oublié ?
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="block w-full text-sm text-[#059669]"
              >
                Pas de compte ? Inscrivez-vous
              </button>
            </>
          )}

          {mode === "signup" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="block w-full text-sm text-[#059669]"
            >
              Déjà un compte ? Connectez-vous
            </button>
          )}

          {mode === "reset" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="block w-full text-sm text-[#059669]"
            >
              Retour à la connexion
            </button>
          )}
        </div>
      </form>
    </main>
  );
}