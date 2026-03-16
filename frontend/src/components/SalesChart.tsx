import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ReferenceLine, ResponsiveContainer,
} from "recharts";
import { ProductForecast } from "../types";

const PRODUCT_EMOJI: { keywords: string[]; emoji: string }[] = [
  { keywords: ["jacket", "coat", "parka", "hoodie", "sweater", "fleece"], emoji: "🧥" },
  { keywords: ["boots", "boot"], emoji: "👢" },
  { keywords: ["gloves", "glove", "mittens"], emoji: "🧤" },
  { keywords: ["scarf", "scarves", "wrap"], emoji: "🧣" },
  { keywords: ["goggles", "goggle", "glasses", "sunglasses"], emoji: "🥽" },
  { keywords: ["hat", "beanie", "cap", "helmet"], emoji: "🧢" },
  { keywords: ["shoes", "shoe", "sneakers"], emoji: "👟" },
  { keywords: ["ski", "snowboard"], emoji: "🎿" },
  { keywords: ["pants", "trousers", "jeans"], emoji: "👖" },
  { keywords: ["shirt", "tee", "top"], emoji: "👕" },
  { keywords: ["sock", "socks"], emoji: "🧦" },
  { keywords: ["bag", "backpack"], emoji: "🎒" },
  { keywords: ["thermal", "base", "layer"], emoji: "🩲" },
];

function getEmoji(name: string): string {
  const lower = name.toLowerCase();
  for (const { keywords, emoji } of PRODUCT_EMOJI) {
    if (keywords.some((k) => lower.includes(k))) return emoji;
  }
  return "📦";
}

interface Props {
  products: ProductForecast[];
}

function buildChartData(product: ProductForecast) {
  const history = product.historical_sales.map((s) => ({
    date: s.date,
    actual: s.units_sold,
    forecast: undefined as number | undefined,
  }));
  if (history.length === 0) return { data: [], splitDate: "" };

  const lastDate = new Date(history[history.length - 1].date);
  const dailyForecast = Math.round(product.forecast_7d / 7);
  const forecastPoints = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lastDate);
    d.setDate(d.getDate() + i + 1);
    return { date: d.toISOString().slice(0, 10), actual: undefined as number | undefined, forecast: dailyForecast };
  });

  return { data: [...history, ...forecastPoints], splitDate: history[history.length - 1].date };
}

const URGENCY_COLOR: Record<string, string> = { Critical: "#ef4444", Warning: "#f59e0b", OK: "#22c55e" };

export default function SalesChart({ products }: Props) {
  const [selectedId, setSelectedId] = useState(products[0]?.product_id ?? "");
  const product = products.find((p) => p.product_id === selectedId);

  if (!product) return null;

  const { data, splitDate } = buildChartData(product);
  const urgencyColor = URGENCY_COLOR[product.urgency];

  return (
    <div style={{
      background: "white", borderRadius: 16, padding: "1.5rem",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #f1f5f9",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", marginBottom: 2 }}>Sales & 7-Day Forecast</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              Avg daily: <strong style={{ color: "#334155" }}>{product.avg_daily_sales_7d.toFixed(1)}</strong> units
            </span>
            <span style={{
              fontSize: 11, fontWeight: 700, color: urgencyColor,
              background: urgencyColor + "15", border: `1px solid ${urgencyColor}30`,
              padding: "2px 8px", borderRadius: 20,
            }}>{product.urgency}</span>
          </div>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          style={{
            padding: "0.5rem 0.75rem", borderRadius: 8, border: "1px solid #e2e8f0",
            fontSize: 13, color: "#334155", background: "#f8fafc", cursor: "pointer", fontWeight: 500,
          }}
        >
          {products.map((p) => (
            <option key={p.product_id} value={p.product_id}>{getEmoji(p.name)} {p.name}</option>
          ))}
        </select>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradForecast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.12} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickFormatter={(v: string) => v.slice(5)} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={30} />
          <Tooltip
            contentStyle={{ borderRadius: 10, fontSize: 12, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
            labelFormatter={(l: string) => `📅 ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          {splitDate && (
            <ReferenceLine x={splitDate} stroke="#cbd5e1" strokeDasharray="4 4"
              label={{ value: "Forecast ›", fill: "#94a3b8", fontSize: 10, position: "insideTopRight" }} />
          )}
          <Area type="monotone" dataKey="actual" name="Actual Sales"
            stroke="#3b82f6" strokeWidth={2} fill="url(#gradActual)"
            dot={false} connectNulls={false} />
          <Area type="monotone" dataKey="forecast" name="7-Day Forecast"
            stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 3" fill="url(#gradForecast)"
            dot={{ r: 3, fill: "#f59e0b", strokeWidth: 0 }} connectNulls={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
