import React, { useRef, useState } from "react";
import { uploadCSVs, useSampleData } from "../services/api";
import { ForecastResponse } from "../types";
import Navbar from "./Navbar";

interface Props {
  onResult: (data: ForecastResponse) => void;
}

const FEATURES = [
  { icon: "📈", title: "Demand Forecasting", desc: "7-day exponential smoothing per SKU" },
  { icon: "⚠️",  title: "Urgency Scoring",   desc: "Critical / Warning / OK restock tiers" },
  { icon: "🤖", title: "AI Analysis",        desc: "Claude-powered inventory insights" },
  { icon: "📊", title: "Visual Reports",     desc: "Charts, tables, and export to CSV" },
];

function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloudUploadIcon({ color }: { color: string }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" style={{ transition: "transform 0.2s" }}>
      <path d="M12 16V8m0 0-3 3m3-3 3 3" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3 15a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4 4 4 0 0 0-3.5-3.97A6 6 0 1 0 5 12.1" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export default function FileUpload({ onResult }: Props) {
  const [salesFile, setSalesFile] = useState<File | null>(null);
  const [stockFile, setStockFile] = useState<File | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<"sales" | "stock" | null>(null);
  const salesRef = useRef<HTMLInputElement>(null);
  const stockRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    if (!salesFile || !stockFile) { setError("Please select both CSV files."); return; }
    setLoading(true); setError(null);
    try { onResult(await uploadCSVs(salesFile, stockFile)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Upload failed"); }
    finally { setLoading(false); }
  };

  const handleSample = async () => {
    setLoading(true); setError(null);
    try { onResult(await useSampleData()); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed to load sample data"); }
    finally { setLoading(false); }
  };

  const DropZone = ({
    label, subtitle, file, inputRef, onChange, dragKey,
  }: {
    label: string; subtitle: string; file: File | null;
    inputRef: React.RefObject<HTMLInputElement>;
    onChange: (f: File) => void; dragKey: "sales" | "stock";
  }) => {
    const active = dragOver === dragKey;
    const filled = !!file;

    const borderColor  = filled ? "#22c55e"                    : active ? "#818cf8"                   : "rgba(255,255,255,0.12)";
    const bgColor      = filled ? "rgba(34,197,94,0.08)"       : active ? "rgba(99,102,241,0.1)"      : "rgba(255,255,255,0.03)";
    const iconBg       = filled ? "rgba(34,197,94,0.15)"       : active ? "rgba(99,102,241,0.18)"     : "rgba(255,255,255,0.06)";
    const iconBorder   = filled ? "rgba(34,197,94,0.3)"        : active ? "rgba(99,102,241,0.4)"      : "rgba(255,255,255,0.1)";
    const iconColor    = filled ? "#22c55e"                    : active ? "#818cf8"                   : "#64748b";
    const labelColor   = filled ? "#86efac"                    : "#e2e8f0";

    return (
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(dragKey); }}
        onDragLeave={() => setDragOver(null)}
        onDrop={(e) => {
          e.preventDefault(); setDragOver(null);
          const f = e.dataTransfer.files[0]; if (f) onChange(f);
        }}
        style={{
          flex: 1,
          border: `1.5px dashed ${borderColor}`,
          borderRadius: 16, padding: "1.75rem 1.25rem",
          textAlign: "center", cursor: "pointer",
          background: bgColor,
          transition: "all 0.25s ease",
          transform: active ? "scale(1.025)" : "scale(1)",
          boxShadow: active ? "0 0 24px rgba(99,102,241,0.2)" : filled ? "0 0 16px rgba(34,197,94,0.12)" : "none",
          minHeight: 172, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 10,
        }}
      >
        <input ref={inputRef} type="file" accept=".csv" style={{ display: "none" }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f); }} />

        <div style={{
          width: 56, height: 56, borderRadius: 16,
          background: iconBg, border: `1px solid ${iconBorder}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.25s",
          transform: active ? "translateY(-4px) scale(1.08)" : "scale(1)",
        }}>
          {filled
            ? <span style={{ fontSize: 26 }}>✅</span>
            : <CloudUploadIcon color={iconColor} />
          }
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: labelColor }}>{label}</div>
          <div style={{ fontSize: 11, color: "#475569" }}>{subtitle}</div>
        </div>

        {file ? (
          <div style={{
            fontSize: 11, color: "#22c55e", fontWeight: 600,
            background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)",
            padding: "4px 12px", borderRadius: 20, maxWidth: "90%",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {file.name}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: "#475569" }}>
            Drop file or <span style={{ color: "#818cf8", fontWeight: 600 }}>browse</span>
          </div>
        )}
      </div>
    );
  };

  const canAnalyze = !!salesFile && !!stockFile;

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", position: "relative", overflow: "hidden" }}>

      {/* Floating ambient blobs */}
      <div style={{
        position: "absolute", top: -180, left: -180, width: 560, height: 560,
        background: "radial-gradient(circle, rgba(59,130,246,0.09) 0%, transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
        animation: "float 9s ease-in-out infinite",
      }} />
      <div style={{
        position: "absolute", top: 80, right: -140, width: 480, height: 480,
        background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
        animation: "float 12s ease-in-out infinite reverse",
      }} />
      <div style={{
        position: "absolute", bottom: 0, left: "40%", width: 360, height: 360,
        background: "radial-gradient(circle, rgba(236,72,153,0.06) 0%, transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
        animation: "float 10s ease-in-out 2s infinite",
      }} />

      {/* Hover classes + upload/sample button effects */}
      <style>{`
        .fu-feature:hover {
          transform: translateY(-4px) !important;
          border-color: rgba(255,255,255,0.14) !important;
          background: rgba(255,255,255,0.07) !important;
        }
        .fu-analyze:not(:disabled):hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 10px 30px rgba(59,130,246,0.55) !important;
        }
        .fu-sample:not(:disabled):hover {
          border-color: rgba(255,255,255,0.22) !important;
          color: #e2e8f0 !important;
          background: rgba(255,255,255,0.08) !important;
        }
      `}</style>

      <Navbar />

      {/* ── Hero ── */}
      <div style={{ textAlign: "center", padding: "4rem 2rem 2.5rem", position: "relative", zIndex: 1 }}>

        {/* Badge */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)",
          borderRadius: 20, padding: "6px 18px", marginBottom: "1.5rem",
          animation: "fadeIn 0.7s ease both",
        }}>
          <span style={{
            width: 7, height: 7, borderRadius: "50%", background: "#22c55e",
            display: "inline-block", animation: "pulse-ring 2.2s ease-in-out infinite",
          }} />
          <span style={{ color: "#60a5fa", fontSize: 12, fontWeight: 600, letterSpacing: "0.01em" }}>
            AI-Powered Retail Intelligence
          </span>
        </div>

        {/* Headline */}
        <h1 style={{
          fontSize: "clamp(36px, 5vw, 52px)", fontWeight: 800, color: "white",
          lineHeight: 1.12, marginBottom: "1.25rem", letterSpacing: "-0.035em",
          animation: "fadeUp 0.7s ease 0.1s both",
        }}>
          Predict demand.<br />
          <span style={{
            background: "linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899,#8b5cf6,#3b82f6)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            backgroundSize: "300% auto", animation: "shimmer 5s linear infinite",
          }}>
            Never stockout.
          </span>
        </h1>

        <p style={{
          color: "#64748b", fontSize: 16, maxWidth: 460, margin: "0 auto",
          lineHeight: 1.65, animation: "fadeUp 0.7s ease 0.2s both",
        }}>
          Upload your sales history and stock data. Get AI-powered forecasts and a
          prioritised restock plan in seconds.
        </p>
      </div>

      {/* ── Feature pills ── */}
      <div style={{
        display: "flex", justifyContent: "center", gap: "0.875rem",
        padding: "0 2rem 3rem", flexWrap: "wrap",
        position: "relative", zIndex: 1,
      }}>
        {FEATURES.map(({ icon, title, desc }, i) => (
          <div key={title} className="fu-feature" style={{
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 14, padding: "1.1rem 1.4rem",
            minWidth: 175, flex: "1 1 175px", maxWidth: 215,
            transition: "all 0.22s ease",
            animation: `fadeUp 0.65s ease ${0.3 + i * 0.07}s both`,
          }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>{title}</div>
            <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.5 }}>{desc}</div>
          </div>
        ))}
      </div>

      {/* ── Upload card (dark glassmorphism) ── */}
      <div style={{ display: "flex", justifyContent: "center", padding: "0 2rem 5rem", position: "relative", zIndex: 1 }}>
        <div style={{
          background: "rgba(255,255,255,0.04)",
          backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
          borderRadius: 24, padding: "2.25rem 2.5rem",
          width: "100%", maxWidth: 640,
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.07)",
          animation: "fadeUp 0.75s ease 0.5s both",
        }}>

          <h2 style={{ fontSize: 17, fontWeight: 700, color: "white", marginBottom: 5 }}>
            Upload your data
          </h2>
          <p style={{ color: "#64748b", fontSize: 11.5, marginBottom: "1.75rem", lineHeight: 1.75 }}>
            <strong style={{ color: "#94a3b8" }}>Sales CSV:</strong>{" "}
            <code style={{ background: "rgba(255,255,255,0.08)", color: "#a5b4fc", padding: "2px 7px", borderRadius: 4, fontSize: 11 }}>
              date, product_id, product_name, units_sold
            </code>
            {"   ·   "}
            <strong style={{ color: "#94a3b8" }}>Stock CSV:</strong>{" "}
            <code style={{ background: "rgba(255,255,255,0.08)", color: "#a5b4fc", padding: "2px 7px", borderRadius: 4, fontSize: 11 }}>
              product_id, product_name, current_stock, reorder_point
            </code>
          </p>

          <div style={{ display: "flex", gap: "1rem", marginBottom: "1.75rem" }}>
            <DropZone label="Sales History" subtitle="Historical units sold by date"
              file={salesFile} inputRef={salesRef} onChange={setSalesFile} dragKey="sales" />
            <DropZone label="Current Stock" subtitle="Live inventory snapshot"
              file={stockFile} inputRef={stockRef} onChange={setStockFile} dragKey="stock" />
          </div>

          {error && (
            <div style={{
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)",
              borderRadius: 10, padding: "0.75rem 1rem",
              color: "#fca5a5", fontSize: 13, marginBottom: "1.25rem",
              display: "flex", alignItems: "center", gap: 8,
              animation: "fadeIn 0.3s ease",
            }}>
              ⚠️ {error}
            </div>
          )}

          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              className="fu-analyze"
              onClick={handleSubmit}
              disabled={loading || !canAnalyze}
              style={{
                flex: 1, padding: "0.9rem", borderRadius: 12, border: "none",
                background: canAnalyze
                  ? "linear-gradient(135deg,#3b82f6,#6366f1)"
                  : "rgba(255,255,255,0.07)",
                color: canAnalyze ? "white" : "#374151",
                fontWeight: 700, fontSize: 15,
                cursor: canAnalyze && !loading ? "pointer" : "not-allowed",
                letterSpacing: "-0.01em",
                boxShadow: canAnalyze ? "0 4px 20px rgba(59,130,246,0.4)" : "none",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "all 0.22s ease",
              }}
            >
              {loading ? <><Spinner /> Analyzing with AI…</> : "Analyze Inventory →"}
            </button>

            <button
              className="fu-sample"
              onClick={handleSample}
              disabled={loading}
              style={{
                padding: "0.9rem 1.3rem", borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.05)",
                color: "#94a3b8", fontWeight: 600, fontSize: 13,
                cursor: loading ? "not-allowed" : "pointer",
                whiteSpace: "nowrap", transition: "all 0.22s ease",
              }}
            >
              Try Sample
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
