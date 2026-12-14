"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import CountUp from "./CountUp";

type Delta = { label: string; up: boolean } | null;

export default function Kpi({
  title,
  value,
  unit,
  hint,
  icon,
  href,
  delta,
}: {
  title: string;
  value: number;
  unit?: string;
  hint: string;
  icon: ReactNode;
  href?: string;
  delta?: Delta;
}) {
  const content = (
    <>
      <div className="sg-kpi-top">
        <div className="sg-kpi-icon">{icon}</div>
        {delta && (
          <span className={`sg-delta ${delta.up ? "up" : "down"}`}>
            {delta.up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {delta.label}
          </span>
        )}
      </div>

      <p className="sg-kpi-title">{title}</p>
      <p className="sg-kpi-value">
        <CountUp value={value} />
        {unit && <span className="sg-kpi-unit">{unit}</span>}
      </p>
      <p className="sg-kpi-hint">{hint}</p>
    </>
  );

  return href ? (
    <Link href={href} className="sg-card sg-card-link">
      {content}
    </Link>
  ) : (
    <div className="sg-card">{content}</div>
  );
}