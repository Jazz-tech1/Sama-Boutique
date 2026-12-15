export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  Wallet,
  ShoppingCart,
  Package,
  HandCoins,
  Sparkles,
  Plus,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import Kpi from "./components/Kpi";
import RevenueChart from "./components/RevenueChart";
import ActivityFeed from "./components/ActivityFeed";
import "./glass.css";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

function delta(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? { label: "Nouveau", up: true } : null;
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { label: `${pct >= 0 ? "+" : ""}${pct} %`, up: pct >= 0 };
}

type Insight = { tone: "good" | "warn" | "info"; text: string };

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const day = (offset: number) => {
    const d = new Date(startToday);
    d.setDate(d.getDate() + offset);
    return d;
  };
  const startYesterday = day(-1);
  const start7 = day(-6);
  const startPrev7 = day(-13);
  const start30 = day(-29);

  const mine = { profileId: user.id };

  const [
    today,
    yesterday,
    week,
    prevWeek,
    productCount,
    stockAgg,
    lowStock,
    creditAgg,
    pending,
    topSeller,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { ...mine, createdAt: { gte: startToday } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: { ...mine, createdAt: { gte: startYesterday, lt: startToday } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: { ...mine, createdAt: { gte: start7 } },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { ...mine, createdAt: { gte: startPrev7, lt: start7 } },
      _sum: { total: true },
    }),
    prisma.product.count({ where: mine }),
    prisma.product.aggregate({ where: mine, _sum: { stock: true } }),
    prisma.product.findMany({
      where: { ...mine, stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      take: 5,
    }),
    prisma.lebalmaCredit.aggregate({
      where: { client: mine },
      _sum: { amount: true, amountPaid: true },
    }),
    prisma.order.count({ where: { ...mine, status: "PENDING" } }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: { ...mine, createdAt: { gte: start30 } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 1,
    }),
  ]);

  const revenueToday = today._sum.total ?? 0;
  const revenueYesterday = yesterday._sum.total ?? 0;
  const totalUnits = stockAgg._sum.stock ?? 0;
  const owed =
    (creditAgg._sum.amount ?? 0) - (creditAgg._sum.amountPaid ?? 0);
  const weekRevenue = week._sum.total ?? 0;
  const prevWeekRevenue = prevWeek._sum.total ?? 0;

  const top = topSeller[0];
  const topProduct = top
    ? await prisma.product.findFirst({
        where: { id: top.productId, ...mine },
        select: { name: true },
      })
    : null;
  const topQty = top?._sum?.quantity ?? 0;

  // Sama Intelligence : recommandations calculées sur tes données
  const insights: Insight[] = [];

  if (lowStock.length > 0) {
    const p = lowStock[0];
    insights.push({
      tone: "warn",
      text:
        p.stock === 0
          ? `${p.name} est épuisé. Pensez à le réapprovisionner.`
          : `Attention, le stock de ${p.name} est presque épuisé (${p.stock} restant${p.stock > 1 ? "s" : ""}).`,
    });
  }

  if (prevWeekRevenue > 0) {
    const pct = Math.round(
      ((weekRevenue - prevWeekRevenue) / prevWeekRevenue) * 100
    );
    insights.push(
      pct >= 0
        ? { tone: "good", text: `Vos ventes ont augmenté de ${pct} % cette semaine.` }
        : { tone: "warn", text: `Vos ventes ont baissé de ${Math.abs(pct)} % cette semaine.` }
    );
  } else if (weekRevenue > 0) {
    insights.push({
      tone: "good",
      text: `Bonne semaine : ${fmt(weekRevenue)} FCFA encaissés.`,
    });
  }

  if (topProduct) {
    insights.push({
      tone: "good",
      text: `${topProduct.name} est votre meilleure vente du mois (${topQty} vendu${topQty > 1 ? "s" : ""}).`,
    });
  }

  if (pending > 0) {
    insights.push({
      tone: "info",
      text: `Vous avez ${pending} commande${pending > 1 ? "s" : ""} en attente.`,
    });
  }

  if (owed > 0) {
    insights.push({
      tone: "info",
      text: `Vos clients vous doivent ${fmt(owed)} FCFA (Lebalma).`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      tone: "info",
      text: "Tout est calme. Enregistrez une vente pour recevoir vos premières recommandations.",
    });
  }

  const dateLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <main className="sg-page">
      <div className="sg-wrap">
        <section className="sg-hero">
          <div className="sg-hello">
            <Image
              src="/logo-icon-transparent.png"
              alt="Sama Boutique"
              width={200}
              height={155}
              className="h-14 w-auto object-contain"
              priority
            />
            <div>
              <p className="sg-date">{dateLabel}</p>
              <h1 className="sg-title">Votre boutique</h1>
            </div>
          </div>

          <div className="sg-actions">
            <Link href="/ventes" className="sg-btn sg-btn-primary">
              <Plus size={18} />
              Nouvelle vente
            </Link>
            <Link href="/produits/nouveau" className="sg-btn sg-btn-ghost">
              <Package size={18} />
              Ajouter un produit
            </Link>
          </div>
        </section>

        <section className="sg-kpis">
          <Kpi
            title="Chiffre d'affaires"
            value={Math.round(revenueToday)}
            unit="FCFA"
            hint="aujourd'hui · vs hier"
            icon={<Wallet size={20} />}
            href="/rapports"
            delta={delta(revenueToday, revenueYesterday)}
          />
          <Kpi
            title="Commandes du jour"
            value={today._count}
            hint="ventes enregistrées · vs hier"
            icon={<ShoppingCart size={20} />}
            href="/ventes"
            delta={delta(today._count, yesterday._count)}
          />
          <Kpi
            title="Produits en stock"
            value={totalUnits}
            unit="unités"
            hint={`${productCount} produit${productCount > 1 ? "s" : ""} au catalogue`}
            icon={<Package size={20} />}
            href="/produits"
          />
          <Kpi
            title="Lebalma"
            value={Math.round(owed)}
            unit="FCFA"
            hint="à récupérer auprès des clients"
            icon={<HandCoins size={20} />}
            href="/lebalma"
          />
        </section>

        <section className="sg-row2">
  <RevenueChart />
  <ActivityFeed />
</section>
<section className="sg-row2">
          <div className="sg-card">
            <div className="sg-ai-head">
              <div className="sg-ai-badge">
                <Sparkles size={20} />
              </div>
              <div>
                <h2 className="sg-h2">Sama Intelligence</h2>
                <p className="sg-sub">Recommandations basées sur vos données</p>
              </div>
            </div>

            {insights.slice(0, 5).map((item, index) => (
              <div
                key={item.text}
                className="sg-insight"
                style={{ animationDelay: `${0.08 * index}s` }}
              >
                <span className={`sg-dot ${item.tone}`} />
                <p>{item.text}</p>
              </div>
            ))}
          </div>

          <div className="sg-card">
            <h2 className="sg-h2">Stock faible</h2>
            <p className="sg-sub" style={{ marginBottom: "0.75rem" }}>
              À réapprovisionner
            </p>

            {lowStock.length === 0 && (
              <p className="sg-sub">Aucun produit en stock faible.</p>
            )}

            {lowStock.map((product) => (
              <Link
                key={product.id}
                href={`/produits/${product.id}`}
                className="sg-stock-row"
              >
                <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                  {product.name}
                </span>
                <span
                  className={product.stock === 0 ? "sg-pill out" : "sg-pill"}
                >
                  {product.stock === 0 ? "Épuisé" : `${product.stock} unités`}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <nav className="sticky bottom-0 border-t border-[#064E3B]/10 bg-white px-3 py-3 sm:hidden">
        <div className="grid grid-cols-5 gap-1 text-center">
          <Link href="/" className="text-[#064E3B]">
            <BarChart3 size={20} className="mx-auto" />
            <span className="text-[11px] font-semibold">Accueil</span>
          </Link>

          <Link href="/produits" className="text-gray-400">
            <Package size={20} className="mx-auto" />
            <span className="text-[11px]">Stock</span>
          </Link>

          <Link href="/ventes" className="text-gray-400">
            <ShoppingCart size={20} className="mx-auto" />
            <span className="text-[11px]">Ventes</span>
          </Link>

          <Link href="/lebalma" className="text-gray-400">
            <HandCoins size={20} className="mx-auto" />
            <span className="text-[11px]">Lebalma</span>
          </Link>

          <Link href="/rapports" className="text-gray-400">
            <BarChart3 size={20} className="mx-auto" />
            <span className="text-[11px]">Rapports</span>
          </Link>
        </div>
      </nav>
    </main>
  );
}