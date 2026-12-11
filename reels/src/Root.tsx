import React from "react";
import { Composition, staticFile } from "remotion";
import { Reel } from "./Reel";
import { ReelProps } from "./types";

const FPS = 30;

export const Root: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={{ slug: "copilot-projects-vs-chat" } as ReelProps}
    calculateMetadata={async ({ props }) => {
      const [script, timing] = await Promise.all([
        fetch(staticFile(`${props.slug}/script.json`)).then((r) => r.json()),
        fetch(staticFile(`${props.slug}/timing.json`)).then((r) => r.json()),
      ]);
      return { durationInFrames: Math.ceil(timing.duration * FPS), props: { ...props, script, timing } };
    }}
  />
);
