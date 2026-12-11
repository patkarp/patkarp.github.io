import React from "react";
import { useCurrentFrame, useVideoConfig, spring } from "remotion";
import { Theme, Timing, Word } from "./types";

// Group words into short caption chunks (max 4 words, break on sentence end).
const chunk = (words: Word[]) => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 3 || /[.!?,:]$/.test(w.w)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
};

export const Captions: React.FC<{ timing: Timing; theme: Theme }> = ({ timing, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = timing.scenes.flatMap((s) => chunk(s.words));
  const idx = chunks.findIndex((c, i) => t >= c[0].s && (i === chunks.length - 1 ? t <= c[c.length - 1].e + 0.4 : t < chunks[i + 1][0].s));
  if (idx < 0) return null;
  const c = chunks[idx];
  if (t > c[c.length - 1].e + 0.5) return null;
  const pop = spring({ frame: frame - Math.round(c[0].s * fps), fps, config: { damping: 14, stiffness: 200 } });
  return (
    <div style={{ position: "absolute", top: 1300, left: 60, right: 60, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${0.85 + 0.15 * pop})`, textAlign: "center", fontSize: 64, fontWeight: 900, lineHeight: 1.2,
        textShadow: "0 6px 24px rgba(0,0,0,0.8)", padding: "18px 34px", borderRadius: 28, background: "rgba(5,8,20,0.55)" }}>
        {c.map((w, i) => {
          const active = t >= w.s && t < w.e + 0.05;
          const past = t >= w.e;
          return (
            <span key={i} style={{ color: active ? theme.accent2 : past ? "white" : "rgba(255,255,255,0.55)", marginRight: i < c.length - 1 ? 18 : 0 }}>
              {w.w.toUpperCase()}
            </span>
          );
        })}
      </div>
    </div>
  );
};
