"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function adjustStock(productId: string, delta: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, error: "Non authentifié" };
  }

  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1000) {
    return { ok: false as const, error: "Quantité invalide" };
  }

  const updated = await prisma.product.updateMany({
    where: {
      id: productId,
      profileId: user.id,
      ...(delta < 0 ? { stock: { gte: -delta } } : {}),
    },
    data: {
      stock: delta < 0 ? { decrement: -delta } : { increment: delta },
    },
  });

  if (updated.count === 0) {
    return { ok: false as const, error: "Stock insuffisant" };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, profileId: user.id },
    select: { stock: true },
  });

  revalidatePath("/produits");
  revalidatePath("/");

  return { ok: true as const, stock: product?.stock ?? 0 };
}