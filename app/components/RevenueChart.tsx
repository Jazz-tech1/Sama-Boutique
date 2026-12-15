"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import CountUp from "./CountUp";
import "./charts.css";

type Range = "day" | "week" | "month" | "year";

type Data = {
  labels: string[];
  values: number[];
  counts: number[];
  total: number;
  prevTotal: number;
  sales: number;
};

const RANGES: { value: Range; label: string }[] = [
  { value: "day", label: "Jour" },
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
  { value: "year", label: "Année" },
];

const PREV_LABEL: Record<Range, string> = {
  day: "hier",
  week: "les 7 jours précédents",
  month: "les 30 jours précédents",
  year: "les 12 mois précédents",
};

const W = 600;
const H = 220;
const PAD = 18;

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

function delta(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? { label: "Nouveau", up: true } : null;
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { label: `${pct >= 0 ? "+" : ""}${pct} %`, up: pct >= 0 };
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
    d += ` C ${p1.x + (p2.x - p0.x) * t} ${clamp(
      p1.y + (p2.y - p0.y) * t
    )}, ${p2.x - (p3.x - p1.x) * t} ${clamp(
      p2.y - (p3.y - p1.y) * t
    )}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function RevenueChart() {
  const [range, setRange] = useState<Range>("week");
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    setHover(null);

    fetch(`/api/chart?range=${range}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("bad response");
        return r.json();
      })
      .then((d: Data) => {
        if (!cancelled) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [range]);

  const geo = useMemo(() => {
    if (!data) return null;
    const max = Math.max(1, ...data.values);
    const n = data.values.length;
    const pts = data.values.map((v, i) => ({
      x: n === 1 ? W / 2 : (i / (n - 1)) * W,
      y: H - PAD - (v / max) * (H - PAD * 2),
    }));
    const line = smoothPath(pts, PAD, H - PAD);
    const area = `${line} L ${W} ${H} L 0 ${H} Z`;
    return { pts, line, area };
  }, [data]);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!data || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / rect.width)
    );
    setHover(Math.round(ratio * (data.values.length - 1)));
  }

  const d = data ? delta(data.total, data.prevTotal) : null;
  const hp = hover !== null && geo ? geo.pts[hover] : null;
  const leftPct = hp ? (hp.x / W) * 100 : 0;
  const topPct = hp ? (hp.y / H) * 100 : 0;
  const shiftX = leftPct < 18 ? "0%" : leftPct > 82 ? "-100%" : "-50%";
  const shiftY = topPct < 30 ? "16px" : "calc(-100% - 16px)";

  return (
    <div className="sg-card">
      <div className="sg-chart-head">
        <div>
          <h2 className="sg-h2">Chiffre d&apos;affaires</h2>
          <p className="sg-sub">Comparé à {PREV_LABEL[range]}</p>
          <p className="sg-total">
            {data ? <CountUp value={Math.round(data.total)} /> : "—"}
            <small>FCFA</small>
          </p>
          {d && (
            <span className={`sg-delta ${d.up ? "up" : "down"}`}>
              {d.up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {d.label}
            </span>
          )}
        </div>

        <div className="sg-tabs" role="tablist">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              className={r.value === range ? "sg-tab active" : "sg-tab"}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="sg-skel" style={{ height: "14rem" }} />}

      {!loading && error && (
        <div className="sg-empty">Impossible de charger le graphique.</div>
      )}

      {!loading && !error && data && data.sales === 0 && (
        <div className="sg-empty">Aucune vente sur cette période.</div>
      )}

      {!loading && !error && data && geo && data.sales > 0 && (
        <>
          <div
            key={range}
            ref={boxRef}
            className="sg-plot"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          >
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className="sg-svg sg-reveal"
            >
              <defs>
                <linearGradient id="sgArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="sgStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={0}
                  x2={W}
                  y1={H * f}
                  y2={H * f}
                  className="sg-grid"
                />
              ))}

              <path d={geo.area} fill="url(#sgArea)" />
              <path d={geo.line} stroke="url(#sgStroke)" className="sg-line" />

              {hp && (
                <line x1={hp.x} x2={hp.x} y1={0} y2={H} className="sg-cursor" />
              )}
            </svg>

            {hp && hover !== null && (
              <>
                <span
                  className="sg-dot-hover"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                />
                <div
                  className="sg-tip"
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: `translate(${shiftX}, ${shiftY})`,
                  }}
                >
                  <span style={{ color: "var(--sg-muted)" }}>
                    {data.labels[hover]}
                  </span>
                  <strong>{fmt(data.values[hover])} FCFA</strong>
                  <span style={{ color: "var(--sg-muted)" }}>
                    {data.counts[hover]} vente
                    {data.counts[hover] > 1 ? "s" : ""}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="sg-axis">
            <span>{data.labels[0]}</span>
            <span>{data.labels[Math.floor(data.labels.length / 2)]}</span>
            <span>{data.labels[data.labels.length - 1]}</span>
          </div>
        </>
      )}
    </div>
  );
}

// fin-fichier