export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import ProductList from "./ProductList";

export default async function ProductsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const products = await prisma.product.findMany({
    where: { profileId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, price: true, stock: true },
  });

  return (
    <main className="min-h-screen bg-[#F0FDF4] text-[#14251E]">
      <header className="border-b border-[#064E3B]/10 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B]"
            >
              <ArrowLeft size={20} />
            </a>

            <div>
              <p className="text-xs text-[#059669]">Sama Boutique</p>
              <h1 className="text-xl font-bold">Produits & Stock</h1>
            </div>
          </div>

          <a
            href="/produits/nouveau"
            className="flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-semibold text-white"
          >
            <Plus size={18} />
            Ajouter un produit
          </a>
        </div>
      </header>

      <ProductList products={products} />
    </main>
  );
}