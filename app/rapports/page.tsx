export const dynamic = "force-dynamic";

import type { CSSProperties } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Wallet,
  ShoppingCart,
  Receipt,
  Boxes,
  HandCoins,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import "./rapports.css";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

const PERIODS = [
  { value: 7, label: "7 jours" },
  { value: 30, label: "30 jours" },
  { value: 90, label: "90 jours" },
];

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const shortDate = (d: Date) =>
  d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });

const cv = (c: string) => ({ "--c": c }) as CSSProperties;

const delay = (s: number) => ({ animationDelay: `${s}s` }) as CSSProperties;

function delta(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? { label: "Nouveau", up: true } : null;
  const pct = ((cur - prev) / prev) * 100;
  return { label: `${pct >= 0 ? "+" : ""}${Math.round(pct)} %`, up: pct >= 0 };
}

function smoothPath(
  points: { x: number; y: number }[],
  minY: number,
  maxY: number
) {
  if (points.length < 2) return "";
  const clamp = (v: number) => Math.min(maxY, Math.max(minY, v));
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const t = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = clamp(p1.y + (p2.y - p0.y) * t);
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = clamp(p2.y - (p3.y - p1.y) * t);
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const RANK_GRADIENTS = [
  ["#10F5A0", "#22D3EE"],
  ["#22D3EE", "#A78BFA"],
  ["#A78BFA", "#F472B6"],
  ["#F472B6", "#FBBF24"],
  ["#FBBF24", "#10F5A0"],
];

export default async function RapportsPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const { p } = await searchParams;
  const days = PERIODS.some((x) => String(x.value) === p) ? Number(p) : 7;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const prevSince = new Date(since);
  prevSince.setDate(prevSince.getDate() - days);

  const [orders, prevAgg, products, credits] = await Promise.all([
    prisma.order.findMany({
      where: { profileId: user.id, createdAt: { gte: since } },
      include: {
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.aggregate({
      where: {
        profileId: user.id,
        createdAt: { gte: prevSince, lt: since },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.product.findMany({
      where: { profileId: user.id },
      select: { price: true, stock: true },
    }),
    prisma.lebalmaCredit.findMany({
      where: { client: { profileId: user.id } },
      include: { client: { select: { name: true } } },
    }),
  ]);

  // Ventes
  const revenue = orders.reduce((sum, o) => sum + o.total, 0);
  const salesCount = orders.length;
  const avgBasket = salesCount > 0 ? revenue / salesCount : 0;
  const unitsSold = orders.reduce(
    (sum, o) => sum + o.items.reduce((a, i) => a + i.quantity, 0),
    0
  );

  const revenueDelta = delta(revenue, prevAgg._sum.total ?? 0);
  const salesDelta = delta(salesCount, prevAgg._count);

  // Courbe jour par jour
  const buckets = Array.from({ length: days }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    return { date: d, key: dayKey(d), value: 0 };
  });
  const bucketIndex = new Map(buckets.map((b) => [b.key, b]));
  for (const o of orders) {
    const b = bucketIndex.get(dayKey(o.createdAt));
    if (b) b.value += o.total;
  }
  const maxDay = Math.max(1, ...buckets.map((b) => b.value));
  const bestDay = buckets.reduce((a, b) => (b.value > a.value ? b : a));

  const W = 600;
  const H = 200;
  const PAD = 14;
  const pts = buckets.map((b, i) => ({
    x: buckets.length === 1 ? W / 2 : (i / (buckets.length - 1)) * W,
    y: H - PAD - (b.value / maxDay) * (H - PAD * 2),
  }));
  const lineD = smoothPath(pts, PAD, H - PAD);
  const areaD = `${lineD} L ${W} ${H} L 0 ${H} Z`;

  // Top produits
  const byProduct = new Map<
    string,
    { name: string; qty: number; revenue: number }
  >();
  for (const o of orders) {
    for (const i of o.items) {
      const cur = byProduct.get(i.productId) ?? {
        name: i.product.name,
        qty: 0,
        revenue: 0,
      };
      cur.qty += i.quantity;
      cur.revenue += i.quantity * i.price;
      byProduct.set(i.productId, cur);
    }
  }
  const topProducts = Array.from(byProduct.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
  const maxProd = Math.max(1, ...topProducts.map((x) => x.revenue));

  // Stock
  const totalProducts = products.length;
  const stockValue = products.reduce((sum, x) => sum + x.price * x.stock, 0);
  const lowCount = products.filter((x) => x.stock > 0 && x.stock <= 5).length;
  const outCount = products.filter((x) => x.stock === 0).length;
  const okCount = totalProducts - lowCount - outCount;

  const R = 42;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = [
    { label: "En stock", value: okCount, color: "#10F5A0" },
    { label: "Stock faible", value: lowCount, color: "#FBBF24" },
    { label: "Épuisés", value: outCount, color: "#FB7185" },
  ].map((seg) => {
    const len = totalProducts > 0 ? (seg.value / totalProducts) * C : 0;
    const arc = { ...seg, len, offset };
    offset += len;
    return arc;
  });

  // Lebalma
  const credited = credits.reduce((sum, c) => sum + c.amount, 0);
  const collected = credits.reduce((sum, c) => sum + c.amountPaid, 0);
  const owed = credited - collected;
  const recovery = credited > 0 ? Math.round((collected / credited) * 100) : 0;

  const byClient = new Map<string, number>();
  for (const c of credits) {
    const remaining = c.amount - c.amountPaid;
    if (remaining > 0) {
      byClient.set(c.client.name, (byClient.get(c.client.name) ?? 0) + remaining);
    }
  }
  const topDebtors = Array.from(byClient.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const kpis = [
    {
      title: "Chiffre d'affaires",
      value: `${fmt(revenue)} FCFA`,
      icon: Wallet,
      color: "#10F5A0",
      delta: revenueDelta,
    },
    {
      title: "Ventes",
      value: String(salesCount),
      icon: ShoppingCart,
      color: "#22D3EE",
      delta: salesDelta,
    },
    {
      title: "Panier moyen",
      value: `${fmt(avgBasket)} FCFA`,
      icon: Receipt,
      color: "#A78BFA",
      delta: null,
    },
    {
      title: "Unités vendues",
      value: fmt(unitsSold),
      icon: Boxes,
      color: "#F472B6",
      delta: null,
    },
  ];

  return (
    <main className="rpt">
      <div className="rpt-wrap">
        <div className="rpt-top rpt-in">
          <div className="rpt-head">
            <a href="/" className="rpt-back" aria-label="Retour">
              <ArrowLeft size={20} />
            </a>
            <div>
              <p className="rpt-eyebrow">
                <span className="rpt-dot" />
                Données en direct
              </p>
              <h1 className="rpt-title">Rapports</h1>
            </div>
          </div>

          <div className="rpt-pills">
            {PERIODS.map((period) => (
              <Link
                key={period.value}
                href={`/rapports?p=${period.value}`}
                className={
                  period.value === days ? "rpt-pill active" : "rpt-pill"
                }
              >
                {period.label}
              </Link>
            ))}
          </div>
        </div>

        <section className="rpt-grid-4">
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.title}
                className="rpt-card rpt-kpi rpt-in"
                style={{ ...cv(kpi.color), ...delay(0.06 * (index + 1)) }}
              >
                <div className="rpt-kpi-row">
                  <div className="rpt-kpi-icon">
                    <Icon size={20} />
                  </div>
                  {kpi.delta && (
                    <span
                      className={`rpt-delta ${kpi.delta.up ? "up" : "down"}`}
                    >
                      {kpi.delta.up ? (
                        <TrendingUp size={13} />
                      ) : (
                        <TrendingDown size={13} />
                      )}
                      {kpi.delta.label}
                    </span>
                  )}
                </div>
                <p className="rpt-muted">{kpi.title}</p>
                <p className="rpt-kpi-value">{kpi.value}</p>
              </div>
            );
          })}
        </section>

        <section
          className="rpt-card rpt-in"
          style={{ ...delay(0.3), marginBottom: "1.25rem" }}
        >
          <div className="rpt-row" style={{ marginBottom: "1rem" }}>
            <div>
              <h2 className="rpt-h2">Chiffre d&apos;affaires par jour</h2>
              <p className="rpt-muted">
                Comparé aux {days} jours précédents
              </p>
            </div>
            {salesCount > 0 && (
              <span className="rpt-peak">
                Meilleur jour : {shortDate(bestDay.date)} ·{" "}
                {fmt(bestDay.value)} FCFA
              </span>
            )}
          </div>

          {salesCount === 0 ? (
            <p className="rpt-muted">Aucune vente sur cette période.</p>
          ) : (
            <>
              <div className="rpt-reveal">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  preserveAspectRatio="none"
                  className="rpt-svg"
                >
                  <defs>
                    <linearGradient id="rptArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10F5A0" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#10F5A0" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="rptLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#22D3EE" />
                      <stop offset="50%" stopColor="#10F5A0" />
                      <stop offset="100%" stopColor="#A78BFA" />
                    </linearGradient>
                  </defs>

                  {[0.25, 0.5, 0.75].map((f) => (
                    <line
                      key={f}
                      x1={0}
                      x2={W}
                      y1={H * f}
                      y2={H * f}
                      className="rpt-gridline"
                    />
                  ))}

                  <path d={areaD} fill="url(#rptArea)" />
                  <path
                    d={lineD}
                    fill="none"
                    stroke="url(#rptLine)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="rpt-line"
                  />
                </svg>
              </div>

              <div className="rpt-axis">
                <span>{shortDate(buckets[0].date)}</span>
                <span>{shortDate(buckets[buckets.length - 1].date)}</span>
              </div>
            </>
          )}
        </section>

        <section className="rpt-grid-2">
          <div className="rpt-card rpt-in" style={delay(0.36)}>
            <h2 className="rpt-h2" style={{ marginBottom: "1rem" }}>
              Produits les plus vendus
            </h2>

            {topProducts.length === 0 && (
              <p className="rpt-muted">Aucune vente sur cette période.</p>
            )}

            {topProducts.map((item, index) => {
              const [from, to] = RANK_GRADIENTS[index % RANK_GRADIENTS.length];
              return (
                <div key={item.name} className="rpt-item">
                  <div className="rpt-row">
                    <div className="rpt-row" style={{ justifyContent: "flex-start" }}>
                      <span
                        className="rpt-rank"
                        style={{
                          background: `linear-gradient(135deg, ${from}, ${to})`,
                        }}
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                          {item.name}
                        </p>
                        <p className="rpt-muted">{item.qty} vendu(s)</p>
                      </div>
                    </div>
                    <p style={{ fontWeight: 800, color: from }}>
                      {fmt(item.revenue)} FCFA
                    </p>
                  </div>
                  <div className="rpt-track">
                    <div
                      className="rpt-fill"
                      style={{
                        width: `${(item.revenue / maxProd) * 100}%`,
                        background: `linear-gradient(90deg, ${from}, ${to})`,
                        boxShadow: `0 0 14px ${from}`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rpt-card rpt-in" style={delay(0.42)}>
            <h2 className="rpt-h2" style={{ marginBottom: "1rem" }}>
              Situation du stock
            </h2>

            <div className="rpt-row" style={{ justifyContent: "flex-start", gap: "1.5rem" }}>
              <div className="rpt-donut">
                <svg viewBox="0 0 100 100" width="100%" height="100%">
                  <circle
                    cx="50"
                    cy="50"
                    r={R}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="9"
                  />
                  {arcs.map(
                    (a) =>
                      a.len > 0 && (
                        <circle
                          key={a.label}
                          cx="50"
                          cy="50"
                          r={R}
                          fill="none"
                          stroke={a.color}
                          strokeWidth="9"
                          strokeLinecap="butt"
                          strokeDasharray={`${a.len} ${C - a.len}`}
                          strokeDashoffset={-a.offset}
                          transform="rotate(-90 50 50)"
                          style={{ filter: `drop-shadow(0 0 4px ${a.color})` }}
                        />
                      )
                  )}
                </svg>
                <div className="rpt-donut-center">
                  <p style={{ fontSize: "1.6rem", fontWeight: 800 }}>
                    {totalProducts}
                  </p>
                  <p className="rpt-muted">produits</p>
                </div>
              </div>

              <div style={{ display: "grid", gap: "0.7rem" }}>
                {arcs.map((a) => (
                  <div key={a.label} className="rpt-legend">
                    <span
                      className="rpt-swatch"
                      style={{ background: a.color, color: a.color }}
                    />
                    <span style={{ color: "#c5d2ea" }}>{a.label}</span>
                    <strong>{a.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rpt-row"
              style={{
                marginTop: "1.25rem",
                paddingTop: "1rem",
                borderTop: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <div>
                <p className="rpt-muted">Valeur du stock (prix de vente)</p>
                <p style={{ fontSize: "1.25rem", fontWeight: 800, color: "#22D3EE" }}>
                  {fmt(stockValue)} FCFA
                </p>
              </div>
              {lowCount + outCount > 0 && (
                <span className="rpt-delta down">
                  <AlertTriangle size={13} />
                  {lowCount + outCount} à réapprovisionner
                </span>
              )}
            </div>

            <Link href="/produits" className="rpt-link">
              Gérer le stock →
            </Link>
          </div>
        </section>

        <section className="rpt-card rpt-in" style={delay(0.48)}>
          <div className="rpt-row" style={{ marginBottom: "1rem" }}>
            <div className="rpt-row" style={{ justifyContent: "flex-start" }}>
              <div className="rpt-kpi-icon" style={cv("#A78BFA")}>
                <HandCoins size={20} />
              </div>
              <div>
                <h2 className="rpt-h2">Lebalma</h2>
                <p className="rpt-muted">Crédits clients</p>
              </div>
            </div>
            <Link href="/lebalma" className="rpt-link" style={{ marginTop: 0 }}>
              Voir tout →
            </Link>
          </div>

          <div className="rpt-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <p className="rpt-muted">Total à récupérer</p>
              <p
                style={{
                  fontSize: "2rem",
                  fontWeight: 800,
                  color: "#fff",
                  textShadow: "0 0 26px rgba(167,139,250,0.6)",
                }}
              >
                {fmt(owed)} FCFA
              </p>

              <div className="rpt-row" style={{ marginTop: "1rem" }}>
                <p className="rpt-muted">Taux de recouvrement</p>
                <p style={{ fontWeight: 800, color: "#F472B6" }}>{recovery} %</p>
              </div>
              <div className="rpt-track">
                <div
                  className="rpt-fill"
                  style={{
                    width: `${recovery}%`,
                    background: "linear-gradient(90deg, #A78BFA, #F472B6)",
                    boxShadow: "0 0 14px #A78BFA",
                  }}
                />
              </div>
              <p className="rpt-muted" style={{ marginTop: "0.5rem" }}>
                {fmt(collected)} FCFA encaissés sur {fmt(credited)} FCFA prêtés
              </p>
            </div>

            <div>
              <p className="rpt-muted" style={{ marginBottom: "0.6rem" }}>
                Plus gros restes à payer
              </p>
              {topDebtors.length === 0 && (
                <p className="rpt-muted">Aucun crédit en cours.</p>
              )}
              {topDebtors.map(([name, amount]) => (
                <div
                  key={name}
                  className="rpt-row"
                  style={{
                    padding: "0.55rem 0",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <p style={{ fontWeight: 600 }}>{name}</p>
                  <p style={{ fontWeight: 800, color: "#F472B6" }}>
                    {fmt(amount)} FCFA
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}