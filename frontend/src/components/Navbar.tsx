import { Page } from "../App";

interface Props {
  page?: Page;
  onNavigate?: (p: Page) => void;
  onReset?: () => void;
  stats?: { critical: number; warning: number; ok: number };
}

const NAV_LINKS: { label: string; page: Page; icon: string }[] = [
  { label: "Overview", page: "dashboard", icon: "▤" },
  { label: "Catalog", page: "catalog", icon: "⊞" },
];

export default function Navbar({ page, onNavigate, onReset, stats }: Props) {
  const dateStr = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100, height: 56,
      background: "rgba(15,23,42,0.96)",
      backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
      borderBottom: "1px solid rgba(255,255,255,0.06)",
      display: "flex", alignItems: "center", padding: "0 1.5rem", gap: "1rem",
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "0 0 auto" }}>
        <div style={{
          width: 30, height: 30, borderRadius: 8,
          background: "linear-gradient(135deg,#3b82f6,#6366f1)",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
        }}>📦</div>
        <span style={{ color: "white", fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>
          Demand<span style={{ color: "#60a5fa" }}>IQ</span>
        </span>
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />

      {/* Nav links — only when on dashboard or catalog */}
      {onNavigate && (
        <div style={{ display: "flex", gap: 2 }}>
          {NAV_LINKS.map(({ label, page: p, icon }) => {
            const active = page === p;
            return (
              <button
                key={p}
                onClick={() => onNavigate(p)}
                style={{
                  padding: "5px 12px", borderRadius: 7, border: "none",
                  background: active ? "rgba(59,130,246,0.15)" : "transparent",
                  color: active ? "#60a5fa" : "#64748b",
                  fontSize: 13, fontWeight: active ? 600 : 500,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  transition: "all 0.15s",
                  outline: active ? "1px solid rgba(59,130,246,0.25)" : "none",
                }}
                onMouseEnter={(e) => { if (!active) (e.currentTarget.style.color = "#94a3b8"); }}
                onMouseLeave={(e) => { if (!active) (e.currentTarget.style.color = "#64748b"); }}
              >
                <span style={{ fontSize: 12 }}>{icon}</span>
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Status badges */}
      {stats && (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {[
            { label: "Critical", count: stats.critical, color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
            { label: "Warning",  count: stats.warning,  color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
            { label: "OK",       count: stats.ok,       color: "#22c55e", bg: "rgba(34,197,94,0.12)"  },
          ].map(({ label, count, color, bg }) => (
            <span key={label} style={{
              background: bg, color, border: `1px solid ${color}30`,
              padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
            }}>
              {count} {label}
            </span>
          ))}
        </div>
      )}

      <div style={{ flex: 1 }} />

      <span style={{ color: "#475569", fontSize: 12, fontWeight: 500 }}>{dateStr}</span>

      {onReset && (
        <button
          onClick={onReset}
          style={{
            padding: "6px 14px", borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.06)", color: "#94a3b8",
            fontSize: 13, fontWeight: 500, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6, transition: "all 0.15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; e.currentTarget.style.color = "white"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "#94a3b8"; }}
        >
          ← New Upload
        </button>
      )}
    </nav>
  );
}
