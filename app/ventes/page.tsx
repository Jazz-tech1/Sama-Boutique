export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import SaleForm from "./SaleForm";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export default async function VentesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [products, orders] = await Promise.all([
    prisma.product.findMany({
      where: { profileId: user.id, stock: { gt: 0 } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, price: true, stock: true },
    }),
    prisma.order.findMany({
      where: { profileId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { items: { include: { product: true } } },
    }),
  ]);

  return (
    <main className="min-h-screen bg-[#F0FDF4] text-[#14251E]">
      <header className="border-b border-[#064E3B]/10 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4 sm:px-8">
          <a
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B]"
          >
            <ArrowLeft size={20} />
          </a>
          <div>
            <p className="text-xs text-[#059669]">Sama Boutique</p>
            <h1 className="text-xl font-bold">Nouvelle vente</h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-8 px-5 py-6 sm:px-8">
        <section className="flex items-center gap-4 rounded-3xl bg-[#064E3B] p-6 text-white">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <ShoppingCart size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold">Encaisser une vente</h2>
            <p className="mt-1 text-sm text-white/70">
              Choisissez les produits et les quantités. Le stock se met à jour
              automatiquement.
            </p>
          </div>
        </section>

        <SaleForm products={products} />

        <section>
          <h2 className="mb-3 text-lg font-bold">Dernières ventes</h2>

          {orders.length === 0 && (
            <p className="rounded-2xl bg-white p-5 text-sm text-gray-500 shadow-sm">
              Aucune vente pour le moment.
            </p>
          )}

          <div className="space-y-3">
            {orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-[#064E3B]/10 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-400">
                    {order.createdAt.toLocaleString("fr-FR")}
                  </p>
                  <p className="font-bold text-[#064E3B]">
                    {fmt(order.total)} FCFA
                  </p>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {order.items
                    .map((i) => `${i.quantity} × ${i.product.name}`)
                    .join(", ")}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}