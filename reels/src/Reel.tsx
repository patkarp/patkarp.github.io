import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { ReelProps, Theme } from "./types";
import { Background } from "./Background";
import { Captions } from "./Captions";
import { VisualFor } from "./visuals";

const fontFamily = "Inter, sans-serif";

export const Reel: React.FC<ReelProps> = ({ slug, script, timing }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  if (!script || !timing) return null;
  const theme: Theme = { accent: script.theme?.accent ?? "#7c5cff", accent2: script.theme?.accent2 ?? "#22d3ee" };
  const progress = frame / durationInFrames;
  return (
    <AbsoluteFill style={{ fontFamily, color: "white", backgroundColor: "#070a17" }}>
      <Background theme={theme} />
      <Audio src={staticFile(`${slug}/voice.wav`)} />
      {timing.scenes.map((t, i) => {
        const from = Math.round(t.start * fps);
        const dur = Math.max(1, Math.round(t.end * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`Scene ${i + 1}: ${script.scenes[i].visual.type}`}>
            <SceneFrame dur={dur}>
              <VisualFor visual={script.scenes[i].visual} theme={theme} />
            </SceneFrame>
          </Sequence>
        );
      })}
      <Captions timing={timing} theme={theme} />
      {/* progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${progress * 100}%`,
        background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` }} />
      {script.footer && (
        <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontSize: 30, fontWeight: 700,
          letterSpacing: 2, opacity: 0.55 }}>{script.footer}</div>
      )}
    </AbsoluteFill>
  );
};

const SceneFrame: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, 8, dur - 8, dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(f, [0, 12], [40, 0], { extrapolateRight: "clamp" });
  const scale = interpolate(f, [dur - 8, dur], [1, 0.96], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${y}px) scale(${scale})`, padding: "190px 80px 0", alignItems: "center" }}>
      <div style={{ width: "100%", height: 1060, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};
