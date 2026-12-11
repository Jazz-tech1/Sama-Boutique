"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Non authentifie");
  }
  return user;
}

export async function createCredit(formData: FormData) {
  const user = await requireUser();

  const name = ((formData.get("name") as string) || "").trim();
  const phone = ((formData.get("phone") as string) || "").trim() || null;
  const amount = parseFloat(formData.get("amount") as string);
  const productId = ((formData.get("productId") as string) || "") || null;
  let productName = ((formData.get("productName") as string) || "").trim() || null;

  if (!name || !amount || amount <= 0) return;

  let linkedProductId: string | null = null;
  if (productId) {
    const product = await prisma.product.findFirst({
      where: { id: productId, profileId: user.id },
    });
    if (product) {
      linkedProductId = product.id;
      productName = productName ?? product.name;
    }
  }

  let client = await prisma.lebalmaClient.findFirst({
    where: { profileId: user.id, name },
  });

  if (!client) {
    client = await prisma.lebalmaClient.create({
      data: { name, phone, profileId: user.id },
    });
  }

  await prisma.lebalmaCredit.create({
    data: {
      amount,
      productName,
      productId: linkedProductId,
      clientId: client.id,
    },
  });

  revalidatePath("/lebalma");
}

export async function addPayment(creditId: string, formData: FormData) {
  const user = await requireUser();

  const amount = parseFloat(formData.get("amount") as string);
  if (!amount || amount <= 0) return;

  const credit = await prisma.lebalmaCredit.findFirst({
    where: { id: creditId, client: { profileId: user.id } },
  });

  if (!credit) {
    throw new Error("Credit introuvable");
  }

  const remaining = credit.amount - credit.amountPaid;
  const payment = Math.min(amount, remaining);
  if (payment <= 0) return;

  const newPaid = credit.amountPaid + payment;
  const status = newPaid >= credit.amount ? "PAID" : "PARTIAL";

  await prisma.$transaction([
    prisma.lebalmaPayment.create({
      data: { amount: payment, creditId },
    }),
    prisma.lebalmaCredit.update({
      where: { id: creditId },
      data: { amountPaid: newPaid, status },
    }),
  ]);

  revalidatePath("/lebalma");
}