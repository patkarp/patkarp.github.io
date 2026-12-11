import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Theme } from "./types";

export const Background: React.FC<{ theme: Theme }> = ({ theme }) => {
  const f = useCurrentFrame();
  const blob = (color: string, x: number, y: number, r: number, phase: number) => (
    <div style={{ position: "absolute", left: x + Math.sin(f / 70 + phase) * 120, top: y + Math.cos(f / 85 + phase) * 140,
      width: r, height: r, borderRadius: "50%", background: color, filter: "blur(160px)", opacity: 0.35 }} />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {blob(theme.accent, -200, 100, 800, 0)}
      {blob(theme.accent2, 500, 1100, 700, 2)}
      <AbsoluteFill style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
        backgroundSize: "60px 60px", backgroundPosition: `0 ${(f * 0.6) % 60}px`,
      }} />
    </AbsoluteFill>
  );
};
