export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { ArrowLeft, HandCoins } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { createCredit, addPayment } from "./actions";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

const statusLabel = {
  PENDING: { text: "En attente", style: "bg-orange-50 text-orange-600" },
  PARTIAL: { text: "Partiel", style: "bg-blue-50 text-blue-600" },
  PAID: { text: "Payé", style: "bg-green-50 text-green-600" },
} as const;

export default async function LebalmaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [clients, products] = await Promise.all([
    prisma.lebalmaClient.findMany({
      where: { profileId: user.id },
      include: { credits: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { profileId: user.id },
      orderBy: { name: "asc" },
    }),
  ]);

  const rows = clients.map((client) => ({
    client,
    owed: client.credits.reduce((sum, c) => sum + (c.amount - c.amountPaid), 0),
  }));

  const totalOwed = rows.reduce((sum, r) => sum + r.owed, 0);

  return (
    <main className="min-h-screen bg-[#F0FDF4] text-[#14251E]">
      <header className="border-b border-[#064E3B]/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4 sm:px-8">
          <a
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B]"
          >
            <ArrowLeft size={20} />
          </a>
          <div>
            <p className="text-xs text-[#059669]">Sama Boutique</p>
            <h1 className="text-xl font-bold">Lebalma</h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-5 py-6 sm:px-8">
        <section className="rounded-3xl bg-[#064E3B] p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <HandCoins size={28} />
            </div>
            <div>
              <p className="text-sm text-white/70">Total à récupérer</p>
              <p className="text-3xl font-bold">{fmt(totalOwed)} FCFA</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold">Nouveau crédit</h2>

          <form action={createCredit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              name="name"
              required
              placeholder="Nom du client"
              className="rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 outline-none focus:border-[#064E3B]"
            />
            <input
              name="phone"
              placeholder="Téléphone (facultatif)"
              className="rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 outline-none focus:border-[#064E3B]"
            />
            <input
              name="amount"
              type="number"
              min="1"
              required
              placeholder="Montant du crédit (FCFA)"
              className="rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 outline-none focus:border-[#064E3B]"
            />
            <select
              name="productId"
              className="rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 outline-none focus:border-[#064E3B]"
            >
              <option value="">Aucun produit précis</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
            <input
              name="productName"
              placeholder="Détail libre (ex : riz + huile)"
              className="rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 outline-none focus:border-[#064E3B] sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#10B981] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#059669] sm:col-span-2"
            >
              Enregistrer le crédit
            </button>
          </form>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold">Clients</h2>

          {rows.length === 0 && (
            <p className="rounded-2xl bg-white p-5 text-sm text-gray-500 shadow-sm">
              Aucun crédit pour le moment.
            </p>
          )}

          {rows.map(({ client, owed }) => (
            <article
              key={client.id}
              className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="font-bold">{client.name}</h3>
                  {client.phone && (
                    <p className="text-xs text-gray-400">{client.phone}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Reste à payer</p>
                  <p className="text-lg font-bold text-[#064E3B]">{fmt(owed)} FCFA</p>
                </div>
              </div>

              <div className="space-y-3">
                {client.credits.map((credit) => {
                  const remaining = credit.amount - credit.amountPaid;
                  const label = statusLabel[credit.status];

                  return (
                    <div
                      key={credit.id}
                      className="rounded-xl bg-[#F0FDF4] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold">
                            {credit.productName ?? "Crédit"} · {fmt(credit.amount)} FCFA
                          </p>
                          <p className="text-xs text-gray-400">
                            Payé : {fmt(credit.amountPaid)} FCFA ·{" "}
                            {credit.createdAt.toLocaleDateString("fr-FR")}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${label.style}`}
                        >
                          {label.text}
                        </span>
                      </div>

                      {credit.status !== "PAID" && (
                        <form
                          action={addPayment.bind(null, credit.id)}
                          className="mt-3 flex gap-2"
                        >
                          <input
                            name="amount"
                            type="number"
                            min="1"
                            max={remaining}
                            required
                            placeholder={`Paiement (max ${fmt(remaining)})`}
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-[#064E3B]"
                          />
                          <button
                            type="submit"
                            className="whitespace-nowrap rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#059669]"
                          >
                            Encaisser
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}