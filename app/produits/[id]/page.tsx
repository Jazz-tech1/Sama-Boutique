import { ArrowLeft, Package, Save } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { updateProduct, deleteProduct } from "../actions";
import DeleteButton from "./DeleteButton";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const product = await prisma.product.findFirst({
    where: { id, profileId: user.id },
  });

  if (!product) {
    notFound();
  }

  const updateWithId = updateProduct.bind(null, id);

  async function handleDelete() {
    "use server";
    await deleteProduct(id);
    redirect("/produits");
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-[#F0FDF4] px-4 py-3 text-[#14251E] outline-none transition focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20";

  return (
    <main className="min-h-screen bg-[#F0FDF4] text-[#14251E]">
      <header className="border-b border-[#064E3B]/10 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4 sm:px-8">
          <a
            href="/produits"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B]"
          >
            <ArrowLeft size={20} />
          </a>
          <div>
            <p className="text-xs text-[#059669]">Sama Boutique</p>
            <h1 className="text-xl font-bold">Modifier le produit</h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <div className="mb-6 rounded-3xl bg-[#064E3B] p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Package size={28} />
            </div>
            <div>
              <h2 className="text-xl font-bold">{product.name}</h2>
              <p className="mt-1 text-sm text-white/70">
                Modifiez les informations de ce produit.
              </p>
            </div>
          </div>
        </div>

        <form
          action={updateWithId}
          className="rounded-3xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Nom du produit
              </label>
              <input
                name="name"
                defaultValue={product.name}
                required
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Prix de vente
                </label>
                <div className="relative">
                  <input
                    type="number"
                    name="sellingPrice"
                    min="0"
                    defaultValue={product.price}
                    required
                    className={`${inputClass} pr-16`}
                  />
                  <span className="absolute right-4 top-3.5 text-xs font-semibold text-gray-400">
                    FCFA
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Quantité en stock
                </label>
                <input
                  type="number"
                  name="stock"
                  min="0"
                  defaultValue={product.stock}
                  required
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <a
              href="/produits"
              className="rounded-xl border border-gray-200 px-5 py-3 text-center text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Annuler
            </a>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#059669]"
            >
              <Save size={18} />
              Enregistrer les modifications
            </button>
          </div>
        </form>

        <div className="mt-4">
          <DeleteButton action={handleDelete} />
        </div>
      </div>
    </main>
  );
}

// fin-fichier