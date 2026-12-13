"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type SaleItem = { productId: string; quantity: number };

export async function createSale(items: SaleItem[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, error: "Non authentifié" };
  }

  const clean = items.filter(
    (i) => i.productId && Number.isInteger(i.quantity) && i.quantity > 0
  );

  if (clean.length === 0) {
    return { ok: false as const, error: "Aucun produit sélectionné" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      let total = 0;
      const lines: { productId: string; quantity: number; price: number }[] = [];

      for (const item of clean) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, profileId: user.id },
        });

        if (!product) {
          throw new Error("Produit introuvable");
        }

        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            profileId: user.id,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });

        if (updated.count === 0) {
          throw new Error(`Stock insuffisant pour ${product.name}`);
        }

        total += product.price * item.quantity;
        lines.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price,
        });
      }

      await tx.order.create({
        data: {
          status: "DELIVERED",
          total,
          profileId: user.id,
          items: { create: lines },
        },
      });
    });
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Erreur pendant la vente",
    };
  }

  revalidatePath("/ventes");
  revalidatePath("/produits");
  revalidatePath("/");

  return { ok: true as const };
}