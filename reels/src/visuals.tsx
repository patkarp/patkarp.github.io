import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Theme, Visual } from "./types";

type P = { v: Visual; theme: Theme };

const useIn = (delay: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 15, stiffness: 120 } });
};

const Title: React.FC<{ text: string; theme: Theme }> = ({ text, theme }) => {
  const a = useIn(0);
  return (
    <div style={{ fontSize: 76, fontWeight: 900, marginBottom: 60, opacity: a, transform: `translateY(${(1 - a) * 30}px)`,
      background: `linear-gradient(90deg, #fff, ${theme.accent2})`, WebkitBackgroundClip: "text", color: "transparent", textAlign: "center" }}>
      {text}
    </div>
  );
};

const Card: React.FC<{ children: React.ReactNode; theme: Theme; glow?: boolean; style?: React.CSSProperties }> = ({ children, theme, glow, style }) => (
  <div style={{ background: "rgba(255,255,255,0.06)", border: `2px solid ${glow ? theme.accent2 : "rgba(255,255,255,0.14)"}`,
    borderRadius: 32, padding: "30px 40px", fontSize: 48, fontWeight: 700, textAlign: "center",
    boxShadow: glow ? `0 0 60px ${theme.accent2}55` : "0 20px 60px rgba(0,0,0,0.35)", ...style }}>
    {children}
  </div>
);

const Note: React.FC<{ text?: string; delay: number; theme: Theme }> = ({ text, delay, theme }) => {
  const a = useIn(delay);
  if (!text) return null;
  return <div style={{ marginTop: 60, fontSize: 44, fontWeight: 700, color: theme.accent2, opacity: a, textAlign: "center" }}>{text}</div>;
};

const Hook: React.FC<P> = ({ v, theme }) => {
  const frame = useCurrentFrame();
  const a = useIn(0), b = useIn(10);
  const lines: string[] = v.text.split("\n");
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ display: "inline-block", fontSize: 38, fontWeight: 800, letterSpacing: 4, textTransform: "uppercase", padding: "12px 30px",
        borderRadius: 999, background: theme.accent, opacity: a, marginBottom: 60 }}>{v.kicker}</div>
      {lines.map((l, i) => {
        const s = useIn(8 + i * 8);
        return (
          <div key={i} style={{ fontSize: 120, fontWeight: 900, lineHeight: 1.05, opacity: s, transform: `scale(${0.7 + 0.3 * s})`,
            color: i === lines.length - 1 ? theme.accent2 : "white" }}>{l}</div>
        );
      })}
      <div style={{ marginTop: 70, height: 14, borderRadius: 7, background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`,
        width: interpolate(b, [0, 1], [0, 700]), marginLeft: "auto", marginRight: "auto",
        opacity: 0.6 + 0.4 * Math.sin(frame / 6) }} />
    </div>
  );
};

const Loop: React.FC<P> = ({ v, theme }) => {
  const frame = useCurrentFrame();
  const steps: string[] = v.steps;
  const R = 300;
  const active = Math.floor(frame / 22) % steps.length;
  const spin = useIn(0);
  return (
    <>
      <Title text={v.title} theme={theme} />
      <div style={{ position: "relative", width: 2 * R + 300, height: 2 * R + 160 }}>
        <svg width={2 * R + 300} height={2 * R + 160} style={{ position: "absolute" }}>
          <circle cx={R + 150} cy={R + 80} r={R} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={6} strokeDasharray="20 18"
            strokeDashoffset={-frame * 2} />
        </svg>
        {steps.map((s, i) => {
          const ang = (i / steps.length) * Math.PI * 2 - Math.PI / 2;
          const x = R + 150 + Math.cos(ang) * R * spin, y = R + 80 + Math.sin(ang) * R * spin;
          const on = i === active;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${on ? 1.12 : 1})` }}>
              <Card theme={theme} glow={on} style={{ minWidth: 250, background: on ? `${theme.accent}cc` : "rgba(20,24,45,0.9)" }}>{s}</Card>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: R + 150, top: R + 80, transform: "translate(-50%,-50%)", fontSize: 130, opacity: 0.9,
          rotate: `${frame * 3}deg`, color: theme.accent2, fontWeight: 900 }}>⟳</div>
      </div>
      <Note text={v.note} delay={40} theme={theme} />
    </>
  );
};

const Flow: React.FC<P> = ({ v, theme }) => {
  const nodes: string[] = v.nodes;
  return (
    <>
      <Title text={v.title} theme={theme} />
      {nodes.map((n, i) => {
        const a = useIn(10 + i * 14);
        const last = i === nodes.length - 1;
        return (
          <React.Fragment key={i}>
            <div style={{ opacity: a, transform: `translateX(${(1 - a) * (i % 2 ? 200 : -200)}px)`, width: "88%" }}>
              <Card theme={theme} glow={last} style={{ fontFamily: n.includes(".md") ? "monospace" : undefined,
                background: last ? `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` : undefined }}>{n}</Card>
            </div>
            {!last && (
              <div style={{ fontSize: 64, lineHeight: 1, margin: "14px 0", color: theme.accent2, opacity: useIn(16 + i * 14) }}>↓</div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};

const Hub: React.FC<P> = ({ v, theme }) => {
  const frame = useCurrentFrame();
  const items: string[] = v.items;
  const R = 330, W = 900, H = 820, cx = W / 2, cy = H / 2;
  const c = useIn(4);
  return (
    <>
      <Title text={v.title} theme={theme} />
      <div style={{ position: "relative", width: W, height: H }}>
        <svg width={W} height={H} style={{ position: "absolute" }}>
          {items.map((_, i) => {
            const ang = (i / items.length) * Math.PI * 2 - Math.PI / 4;
            const a = useIn(14 + i * 10);
            return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(ang) * R * a} y2={cy + Math.sin(ang) * R * a}
              stroke={theme.accent2} strokeWidth={5} strokeDasharray="14 10" strokeDashoffset={frame * 2} opacity={0.8} />;
          })}
        </svg>
        {items.map((it, i) => {
          const ang = (i / items.length) * Math.PI * 2 - Math.PI / 4;
          const a = useIn(14 + i * 10);
          return (
            <div key={i} style={{ position: "absolute", left: cx + Math.cos(ang) * R, top: cy + Math.sin(ang) * R,
              transform: `translate(-50%,-50%) scale(${a})` }}>
              <Card theme={theme} style={{ background: "rgba(20,24,45,0.95)", minWidth: 270 }}>{it}</Card>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: cx, top: cy, transform: `translate(-50%,-50%) scale(${c * (1 + 0.04 * Math.sin(frame / 8))})`,
          width: 260, height: 260, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
          background: `radial-gradient(circle, ${theme.accent}, ${theme.accent}88)`, boxShadow: `0 0 90px ${theme.accent}`,
          fontSize: 50, fontWeight: 900 }}>{v.center}</div>
      </div>
      <Note text={v.note} delay={60} theme={theme} />
    </>
  );
};

const Compare: React.FC<P> = ({ v, theme }) => {
  const rows: string[][] = v.rows;
  const h = useIn(0);
  const cell: React.CSSProperties = { padding: "26px 18px", fontSize: 40, fontWeight: 700, textAlign: "center" };
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "grid", gridTemplateColumns: "0.62fr 1fr 1.15fr", gap: 14, opacity: h, marginBottom: 14 }}>
        <div />
        <div style={{ ...cell, fontSize: 44, borderRadius: 24, background: "rgba(255,80,100,0.25)", border: "2px solid rgba(255,80,100,0.6)" }}>{v.left}</div>
        <div style={{ ...cell, fontSize: 44, borderRadius: 24, background: `${theme.accent}66`, border: `2px solid ${theme.accent2}` }}>{v.right}</div>
      </div>
      {rows.map(([k, l, r], i) => {
        const a = useIn(12 + i * 12);
        return (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "0.62fr 1fr 1.15fr", gap: 14, marginBottom: 14, opacity: a,
            transform: `translateY(${(1 - a) * 40}px)` }}>
            <div style={{ ...cell, color: "rgba(255,255,255,0.6)", textAlign: "left" }}>{k}</div>
            <div style={{ ...cell, borderRadius: 20, background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.75)" }}>✕ {l}</div>
            <div style={{ ...cell, borderRadius: 20, background: "rgba(34,211,238,0.12)", color: theme.accent2 }}>✓ {r}</div>
          </div>
        );
      })}
    </div>
  );
};

const Steps: React.FC<P> = ({ v, theme }) => {
  const items: string[] = v.items;
  return (
    <>
      <Title text={v.title} theme={theme} />
      {items.map((it, i) => {
        const a = useIn(12 + i * 40);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 36, width: "100%", marginBottom: 40, opacity: a,
            transform: `translateX(${(1 - a) * -120}px)` }}>
            <div style={{ flex: "0 0 120px", height: 120, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 60, fontWeight: 900, background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})` }}>{i + 1}</div>
            <Card theme={theme} style={{ flex: 1, textAlign: "left", fontSize: it.startsWith(".") ? 40 : 48,
              fontFamily: it.startsWith(".") ? "monospace" : undefined }}>{it}</Card>
          </div>
        );
      })}
    </>
  );
};

const Cta: React.FC<P> = ({ v, theme }) => {
  const frame = useCurrentFrame();
  const a = useIn(0), b = useIn(14), c = useIn(26);
  return (
    <div style={{ textAlign: "center" }}>
      {v.text.split("\n").map((l: string, i: number) => (
        <div key={i} style={{ fontSize: 92, fontWeight: 900, lineHeight: 1.1, opacity: a, color: i ? theme.accent2 : "white" }}>{l}</div>
      ))}
      <div style={{ fontSize: 46, fontWeight: 700, marginTop: 60, opacity: b }}>{v.sub}</div>
      <div style={{ display: "inline-block", marginTop: 70, fontSize: 54, fontWeight: 900, padding: "28px 70px", borderRadius: 999,
        background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`, opacity: c,
        transform: `scale(${c * (1 + 0.05 * Math.sin(frame / 5))})`, boxShadow: `0 0 70px ${theme.accent}` }}>{v.button}</div>
    </div>
  );
};

const MAP: Record<string, React.FC<P>> = { hook: Hook, loop: Loop, flow: Flow, hub: Hub, compare: Compare, steps: Steps, cta: Cta };

export const VisualFor: React.FC<{ visual: Visual; theme: Theme }> = ({ visual, theme }) => {
  const C = MAP[visual.type];
  if (!C) return <div style={{ fontSize: 60 }}>Unknown visual: {visual.type}</div>;
  return <C v={visual} theme={theme} />;
};
