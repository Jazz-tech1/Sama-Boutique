import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const RANGES = ["day", "week", "month", "year"] as const;
type Range = (typeof RANGES)[number];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const param = new URL(req.url).searchParams.get("range");
  const range: Range = RANGES.includes(param as Range)
    ? (param as Range)
    : "week";

  const today = startOfDay(new Date());

  let size: number;
  let start: Date;
  let prevStart: Date;

  if (range === "day") {
    size = 24;
    start = today;
    prevStart = new Date(today);
    prevStart.setDate(prevStart.getDate() - 1);
  } else if (range === "week" || range === "month") {
    size = range === "week" ? 7 : 30;
    start = new Date(today);
    start.setDate(start.getDate() - (size - 1));
    prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - size);
  } else {
    size = 12;
    start = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    prevStart = new Date(start.getFullYear(), start.getMonth() - 12, 1);
  }

  const orders = await prisma.order.findMany({
    where: { profileId: user.id, createdAt: { gte: prevStart } },
    select: { total: true, createdAt: true },
  });

  const values = Array<number>(size).fill(0);
  const counts = Array<number>(size).fill(0);
  let prevTotal = 0;

  for (const o of orders) {
    if (o.createdAt < start) {
      prevTotal += o.total;
      continue;
    }

    let index: number;
    if (range === "day") {
      index = o.createdAt.getHours();
    } else if (range === "year") {
      index =
        (o.createdAt.getFullYear() - start.getFullYear()) * 12 +
        (o.createdAt.getMonth() - start.getMonth());
    } else {
      index = Math.round(
        (startOfDay(o.createdAt).getTime() - start.getTime()) / 86400000
      );
    }

    if (index >= 0 && index < size) {
      values[index] += o.total;
      counts[index] += 1;
    }
  }

  const labels = Array.from({ length: size }, (_, i) => {
    if (range === "day") return `${String(i).padStart(2, "0")}h`;
    if (range === "year") {
      return new Date(
        start.getFullYear(),
        start.getMonth() + i,
        1
      ).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    }
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
  });

  const total = values.reduce((a, b) => a + b, 0);
  const sales = counts.reduce((a, b) => a + b, 0);

  return NextResponse.json({ range, labels, values, counts, total, prevTotal, sales });
}

// fin-fichier