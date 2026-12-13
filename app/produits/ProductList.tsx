"use client";

import { useState, useTransition } from "react";
import {
  Package,
  Search,
  MoreVertical,
  AlertTriangle,
  Boxes,
  Minus,
  Plus,
} from "lucide-react";
import { adjustStock } from "./stock-actions";

type P = { id: string; name: string; price: number; stock: number };

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export default function ProductList({ products }: { products: P[] }) {
  const [search, setSearch] = useState("");
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const stockOf = (p: P) => overrides[p.id] ?? p.stock;

  const stocks = products.map(stockOf);
  const totalUnits = stocks.reduce((a, b) => a + b, 0);
  const lowCount = stocks.filter((s) => s <= 5).length;
  const outCount = stocks.filter((s) => s === 0).length;

  const visible = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  function change(p: P, delta: number) {
    const current = stockOf(p);
    if (current + delta < 0) return;

    setError("");
    setOverrides((prev) => ({ ...prev, [p.id]: current + delta }));

    startTransition(async () => {
      const res = await adjustStock(p.id, delta);
      if (res.ok) {
        setOverrides((prev) => ({ ...prev, [p.id]: res.stock }));
      } else {
        setOverrides((prev) => ({ ...prev, [p.id]: current }));
        setError(res.error);
      }
    });
  }

  const stats = [
    { label: "Produits", value: products.length, icon: Package, color: "text-[#064E3B]" },
    { label: "Unités en stock", value: fmt(totalUnits), icon: Boxes, color: "text-[#064E3B]" },
    { label: "Stock faible", value: lowCount, icon: AlertTriangle, color: "text-orange-500" },
    { label: "Épuisés", value: outCount, icon: Package, color: "text-red-500" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
      <section className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl bg-white p-4 shadow">
              <Icon className={`mb-3 ${s.color}`} />
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold">{s.value}</p>
            </div>
          );
        })}
      </section>

      <section className="mb-6 rounded-2xl bg-white p-4 shadow">
        <div className="flex items-center gap-3 rounded-xl bg-[#F0FDF4] px-4 py-3">
          <Search size={20} className="text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un produit..."
            className="w-full bg-transparent text-[#14251E] outline-none placeholder:text-gray-400"
          />
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold">Tous les produits</h2>
          <p className="text-sm text-gray-500">
            {visible.length} résultat(s) · ajustez le stock avec + et −.
          </p>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {products.length === 0 && (
          <p className="rounded-2xl bg-white p-5 text-sm text-gray-500 shadow">
            Aucun produit pour le moment. Ajoutez votre premier produit.
          </p>
        )}

        {products.length > 0 && visible.length === 0 && (
          <p className="rounded-2xl bg-white p-5 text-sm text-gray-500 shadow">
            Aucun produit ne correspond à « {search} ».
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const stock = stockOf(p);
            const low = stock <= 5;

            return (
              <article key={p.id} className="rounded-2xl bg-white p-5 shadow">
                <div className="mb-4 flex justify-between">
                  <div className="flex gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B]">
                      <Package size={22} />
                    </div>
                    <div>
                      <h3 className="font-bold">{p.name}</h3>
                      <p className="text-xs text-gray-400">Produit boutique</p>
                    </div>
                  </div>

                  <a
                    href={`/produits/${p.id}`}
                    aria-label="Modifier le produit"
                    className="text-gray-400 hover:text-[#059669]"
                  >
                    <MoreVertical size={20} />
                  </a>
                </div>

                <p className="font-bold">{fmt(p.price)} FCFA</p>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => change(p, -1)}
                      disabled={pending || stock === 0}
                      aria-label="Retirer une unité"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-[#14251E] disabled:opacity-40"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="min-w-8 text-center font-bold">{stock}</span>
                    <button
                      type="button"
                      onClick={() => change(p, 1)}
                      disabled={pending}
                      aria-label="Ajouter une unité"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981] text-white disabled:opacity-40"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <span
                    className={
                      stock === 0
                        ? "text-sm font-semibold text-red-600"
                        : low
                        ? "text-sm font-semibold text-orange-600"
                        : "text-sm font-semibold text-green-600"
                    }
                  >
                    {stock === 0 ? "Épuisé" : low ? "Stock faible" : "En stock"}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}