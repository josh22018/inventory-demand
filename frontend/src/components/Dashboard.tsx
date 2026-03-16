import { ForecastResponse } from "../types";
import AISummary from "./AISummary";
import SalesChart from "./SalesChart";
import RestockTable from "./RestockTable";
import Navbar from "./Navbar";
import { Page } from "../App";

interface Props {
  data: ForecastResponse;
  onReset: () => void;
  onNavigate: (p: Page) => void;
}

export default function Dashboard({ data, onReset, onNavigate }: Props) {
  const critical = data.products.filter((p) => p.urgency === "Critical").length;
  const warning = data.products.filter((p) => p.urgency === "Warning").length;
  const ok = data.products.filter((p) => p.urgency === "OK").length;
  const generatedAt = new Date(data.generated_at).toLocaleString();

  const STAT_CARDS = [
    { label: "Total SKUs", value: data.products.length, icon: "📦", color: "#3b82f6", bg: "#eff6ff", border: "#bfdbfe" },
    { label: "Critical",   value: critical,             icon: "🔴", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
    { label: "Warning",    value: warning,              icon: "🟡", color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
    { label: "Healthy",    value: ok,                   icon: "🟢", color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f8" }}>
      <Navbar page="dashboard" onNavigate={onNavigate} onReset={onReset} stats={{ critical, warning, ok }} />

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "2rem 1.5rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
          {STAT_CARDS.map(({ label, value, icon, color, bg, border }, i) => (
            <div key={label} style={{
              background: "white", borderRadius: 14, padding: "1.25rem 1.5rem",
              border: `1px solid ${border}`, boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              display: "flex", alignItems: "center", gap: 14,
              animation: `fadeUp 0.5s ease ${i * 0.08}s both`,
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, background: bg,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0,
              }}>{icon}</div>
              <div>
                <div style={{ fontSize: 26, fontWeight: 800, color, lineHeight: 1, letterSpacing: "-0.03em" }}>{value}</div>
                <div style={{ fontSize: 12, color: "#64748b", fontWeight: 500, marginTop: 2 }}>{label}</div>
              </div>
            </div>
          ))}
        </div>

        <p style={{ fontSize: 11, color: "#94a3b8", textAlign: "right", marginBottom: "1rem", fontWeight: 500 }}>
          Report generated {generatedAt}
        </p>

        <AISummary summary={data.ai_summary} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem" }}>
          <div style={{ animation: "fadeUp 0.6s ease 0.35s both" }}>
            <SalesChart products={data.products} />
          </div>
          <div style={{ animation: "fadeUp 0.6s ease 0.45s both" }}>
            <RestockTable products={data.products} />
          </div>
        </div>
      </div>
    </div>
  );
}
