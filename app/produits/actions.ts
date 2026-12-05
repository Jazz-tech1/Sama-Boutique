"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Non authentifie");
  }
  return user;
}

export async function deleteProduct(productId: string) {
  const user = await requireUser();

  await prisma.product.deleteMany({
    where: {
      id: productId,
      profileId: user.id,
    },
  });

  revalidatePath("/produits");
}

export async function updateProduct(productId: string, formData: FormData) {
  const user = await requireUser();

  const name = formData.get("name") as string;
  const sellingPrice = parseFloat(formData.get("sellingPrice") as string);
  const stock = parseInt(formData.get("stock") as string, 10);

  await prisma.product.updateMany({
    where: {
      id: productId,
      profileId: user.id,
    },
    data: {
      name,
      price: sellingPrice,
      stock,
    },
  });

  redirect("/produits");
}