import { useEffect, useState } from "react";

interface Props {
  summary: string;
}

const SECTION_META = [
  { icon: "🚨", color: "#dc2626", bg: "#fef2f2", border: "#fecaca", fallbackTitle: "High-Risk Products" },
  { icon: "📈", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe", fallbackTitle: "Demand Trends" },
  { icon: "🛒", color: "#7c3aed", bg: "#f5f3ff", border: "#ddd6fe", fallbackTitle: "Restock Recommendations" },
  { icon: "💡", color: "#0891b2", bg: "#ecfeff", border: "#a5f3fc", fallbackTitle: "Strategic Observations" },
];

function parseSections(text: string): { title: string; body: string }[] {
  const sections: { title: string; body: string }[] = [];
  const re = /\d+\.\s+\*?\*?([^*\n]+)\*?\*?\n([\s\S]*?)(?=\n\d+\.|$)/g;
  let match;
  while ((match = re.exec(text)) !== null) {
    sections.push({ title: match[1].trim(), body: match[2].trim() });
  }
  if (sections.length === 0) {
    // fallback: treat entire text as one blob
    return [{ title: "Analysis", body: text.trim() }];
  }
  return sections;
}

function TypeWriter({ text, speed = 8 }: { text: string; speed?: number }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed(""); setDone(false);
    let i = 0;
    const iv = setInterval(() => {
      if (i < text.length) { setDisplayed(text.slice(0, i + 1)); i++; }
      else { setDone(true); clearInterval(iv); }
    }, speed);
    return () => clearInterval(iv);
  }, [text, speed]);

  return (
    <span>
      {displayed}
      {!done && <span style={{ opacity: 0.6, animation: "blink 1s step-end infinite" }}>|</span>}
    </span>
  );
}

export default function AISummary({ summary }: Props) {
  const sections = parseSections(summary);
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
    const timers = sections.map((_, i) =>
      setTimeout(() => setVisibleCount((c) => Math.max(c, i + 1)), i * 400)
    );
    return () => timers.forEach(clearTimeout);
  }, [summary]);

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: "linear-gradient(135deg, #0f172a, #1e3a5f)",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
        }}>🤖</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a" }}>AI Demand Analysis</div>
          <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>Powered by Claude</div>
        </div>
        {visibleCount < sections.length && (
          <span style={{ marginLeft: "auto", fontSize: 11, color: "#60a5fa", fontWeight: 600,
            background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 20, padding: "3px 10px" }}>
            Analyzing...
          </span>
        )}
      </div>

      {/* Section cards grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: sections.length >= 4 ? "repeat(2, 1fr)" : "1fr",
        gap: "1rem",
      }}>
        {sections.map((sec, i) => {
          const meta = SECTION_META[i] ?? SECTION_META[0];
          const visible = i < visibleCount;
          return (
            <div
              key={i}
              style={{
                background: "white", borderRadius: 14,
                border: `1px solid ${meta.border}`,
                padding: "1.25rem",
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(8px)",
                transition: "opacity 0.4s ease, transform 0.4s ease",
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "0.6rem" }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8, background: meta.bg,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14,
                }}>{meta.icon}</div>
                <span style={{ fontSize: 12, fontWeight: 700, color: meta.color, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {sec.title || meta.fallbackTitle}
                </span>
              </div>
              <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.65 }}>
                {visible && i === visibleCount - 1
                  ? <TypeWriter text={sec.body} />
                  : sec.body}
              </p>
            </div>
          );
        })}
      </div>
      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }`}</style>
    </div>
  );
}
