"use client";

import { useEffect, useRef, useState } from "react";
import { ShoppingBag, Wallet, HandCoins, PackagePlus } from "lucide-react";
import "./charts.css";

type Kind = "sale" | "payment" | "credit" | "product";

type Item = {
  id: string;
  kind: Kind;
  text: string;
  amount: number | null;
  at: string;
};

const ICONS = {
  sale: ShoppingBag,
  payment: Wallet,
  credit: HandCoins,
  product: PackagePlus,
};

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "à l'instant";
  const m = Math.floor(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

export default function ActivityFeed() {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [now, setNow] = useState(0);
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/activity", { cache: "no-store" });
        if (!res.ok) return;
        const { events } = (await res.json()) as { events: Item[] };
        if (!alive) return;

        const prev = known.current;
        if (prev) {
          const added = new Set(
            events.filter((e) => !prev.has(e.id)).map((e) => e.id)
          );
          if (added.size > 0) {
            setFresh(added);
            setTimeout(() => {
              if (alive) setFresh(new Set());
            }, 2500);
          }
        }

        known.current = new Set(events.map((e) => e.id));
        setItems(events);
        setNow(Date.now());
        setLoaded(true);
      } catch {
        // on réessaiera au prochain passage
      }
    }

    load();
    const poll = setInterval(load, 8000);
    const tick = setInterval(() => setNow(Date.now()), 30000);

    return () => {
      alive = false;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  return (
    <div className="sg-card">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h2 className="sg-h2">Activité</h2>
          <p className="sg-sub">Ventes, paiements et nouveautés</p>
        </div>
        <span className="sg-live">
          <span className="sg-live-dot" />
          En direct
        </span>
      </div>

      <div className="sg-feed-list">
        {!loaded &&
          [0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="sg-skel"
              style={{ height: "2.9rem", marginBottom: "0.35rem" }}
            />
          ))}

        {loaded && items.length === 0 && (
          <p className="sg-sub">Aucune activité pour le moment.</p>
        )}

        {items.map((item) => {
          const Icon = ICONS[item.kind];
          return (
            <div
              key={item.id}
              className={fresh.has(item.id) ? "sg-feed-item fresh" : "sg-feed-item"}
            >
              <div className="sg-feed-icon">
                <Icon size={16} />
              </div>
              <div className="sg-feed-body">
                <p className="sg-feed-text">{item.text}</p>
                <p className="sg-feed-time">{ago(item.at, now)}</p>
              </div>
              {item.amount !== null && (
                <span className="sg-feed-amt">{fmt(item.amount)} F</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// fin-fichier