export type Word = { w: string; s: number; e: number };
export type SceneTiming = { start: number; end: number; words: Word[] };
export type Timing = { duration: number; scenes: SceneTiming[] };
export type Visual = { type: string; [k: string]: any };
export type Script = {
  title: string;
  theme?: { accent?: string; accent2?: string };
  footer?: string;
  scenes: { say: string; visual: Visual }[];
};
export type ReelProps = { slug: string; script?: Script; timing?: Timing };
export type Theme = { accent: string; accent2: string };
