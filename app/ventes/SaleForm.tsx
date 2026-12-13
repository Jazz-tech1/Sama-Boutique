"use client";

import { useState, useTransition } from "react";
import { createSale } from "./actions";

type P = { id: string; name: string; price: number; stock: number };

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export default function SaleForm({ products }: { products: P[] }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const visible = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );
  const lines = products.filter((p) => (qty[p.id] ?? 0) > 0);
  const total = lines.reduce((sum, p) => sum + p.price * (qty[p.id] ?? 0), 0);

  function change(id: string, delta: number, max: number) {
    setQty((prev) => {
      const next = Math.min(max, Math.max(0, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: next };
    });
  }

  function submit() {
    setMessage(null);
    const items = lines.map((p) => ({
      productId: p.id,
      quantity: qty[p.id],
    }));

    startTransition(async () => {
      const res = await createSale(items);
      if (res.ok) {
        setQty({});
        setMessage({ type: "ok", text: "Vente enregistrée." });
      } else {
        setMessage({ type: "error", text: res.error });
      }
    });
  }

  return (
    <div className="space-y-4">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un produit..."
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-[#14251E] outline-none focus:border-[#10B981]"
      />

      {products.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-sm text-gray-500 shadow-sm">
          Aucun produit en stock. Ajoutez des produits pour pouvoir vendre.
        </p>
      )}

      <div className="space-y-3">
        {visible.map((p) => {
          const q = qty[p.id] ?? 0;
          return (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-2xl border border-[#064E3B]/10 bg-white p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold">{p.name}</p>
                <p className="text-xs text-gray-400">
                  {fmt(p.price)} FCFA · stock : {p.stock}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => change(p.id, -1, p.stock)}
                  className="h-9 w-9 rounded-xl border border-gray-200 text-lg font-bold"
                >
                  −
                </button>
                <span className="w-6 text-center font-bold">{q}</span>
                <button
                  type="button"
                  onClick={() => change(p.id, 1, p.stock)}
                  className="h-9 w-9 rounded-xl bg-[#10B981] text-lg font-bold text-white"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-0 rounded-2xl border border-[#064E3B]/10 bg-white p-4 shadow-lg">
        {message && (
          <p
            className={`mb-3 rounded-lg p-3 text-sm ${
              message.type === "ok"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-600"
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400">
              {lines.length} produit(s) sélectionné(s)
            </p>
            <p className="text-xl font-bold text-[#064E3B]">
              {fmt(total)} FCFA
            </p>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={lines.length === 0 || pending}
            className="rounded-xl bg-[#10B981] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Enregistrement..." : "Valider la vente"}
          </button>
        </div>
      </div>
    </div>
  );
}