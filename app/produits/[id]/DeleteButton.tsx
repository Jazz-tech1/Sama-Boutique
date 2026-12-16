"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function DeleteButton({
  action,
}: {
  action: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
      >
        <Trash2 size={18} />
        Supprimer ce produit
      </button>
    );
  }

  return (
    <form action={action} className="rounded-xl border border-red-200 p-4">
      <p className="mb-3 text-sm font-semibold text-red-600">
        Supprimer définitivement ce produit ? Ses lignes de vente seront aussi
        supprimées.
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white"
        >
          Oui, supprimer
        </button>
      </div>
    </form>
  );
}

// fin-fichier