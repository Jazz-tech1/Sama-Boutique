import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Kind = "sale" | "payment" | "credit" | "product";

type Event = {
  id: string;
  kind: Kind;
  text: string;
  amount: number | null;
  at: string;
};

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const mine = { profileId: user.id };

  const [orders, payments, credits, products] = await Promise.all([
    prisma.order.findMany({
      where: mine,
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { items: { include: { product: { select: { name: true } } } } },
    }),
    prisma.lebalmaPayment.findMany({
      where: { credit: { client: mine } },
      orderBy: { paidAt: "desc" },
      take: 8,
      include: { credit: { include: { client: { select: { name: true } } } } },
    }),
    prisma.lebalmaCredit.findMany({
      where: { client: mine },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { client: { select: { name: true } } },
    }),
    prisma.product.findMany({
      where: mine,
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, createdAt: true },
    }),
  ]);

  const events: Event[] = [];

  for (const o of orders) {
    const first = o.items[0]?.product.name;
    const more = o.items.length > 1 ? ` +${o.items.length - 1}` : "";
    events.push({
      id: `o-${o.id}`,
      kind: "sale",
      text: first ? `Vente · ${first}${more}` : "Nouvelle vente",
      amount: o.total,
      at: o.createdAt.toISOString(),
    });
  }

  for (const p of payments) {
    events.push({
      id: `p-${p.id}`,
      kind: "payment",
      text: `${p.credit.client.name} a payé`,
      amount: p.amount,
      at: p.paidAt.toISOString(),
    });
  }

  for (const c of credits) {
    events.push({
      id: `c-${c.id}`,
      kind: "credit",
      text: `Crédit pour ${c.client.name}`,
      amount: c.amount,
      at: c.createdAt.toISOString(),
    });
  }

  for (const p of products) {
    events.push({
      id: `n-${p.id}`,
      kind: "product",
      text: `Produit ajouté · ${p.name}`,
      amount: null,
      at: p.createdAt.toISOString(),
    });
  }

  events.sort((a, b) => (a.at < b.at ? 1 : -1));

  return NextResponse.json({ events: events.slice(0, 10) });
}

// fin-fichier