#!/usr/bin/env python3
"""Turn topics/<slug>/script.json into public/<slug>/voice.wav + timing.json.

Voice providers are pluggable: add a function to PROVIDERS that returns
(samples: float32 numpy array, sample_rate) for a sentence. Swap the voice
for a whole reel by changing "voice" in script.json (or VOICE_PROVIDER env).
"""
import json, os, re, sys
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.environ.get("KOKORO_DIR", os.path.join(ROOT, "models"))
SR = 24000

_kokoro = None
def kokoro(text, cfg):
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(os.path.join(MODELS, "kokoro-v1.0.onnx"), os.path.join(MODELS, "voices-v1.0.bin"))
    s, sr = _kokoro.create(text, voice=cfg.get("voice", "am_michael"), speed=cfg.get("speed", 1.0), lang=cfg.get("lang", "en-us"))
    return s.astype(np.float32), sr

def clone(text, cfg):
    # Placeholder for your own cloned voice (e.g. ElevenLabs, or a local
    # XTTS/F5-TTS model trained on your recordings). Return (samples, sr).
    raise NotImplementedError("Add your cloned-voice API call here; see README.md")

PROVIDERS = {"kokoro": kokoro, "clone": clone}

def resample(s, sr):
    if sr == SR: return s
    idx = np.linspace(0, len(s) - 1, int(len(s) * SR / sr))
    return np.interp(idx, np.arange(len(s)), s).astype(np.float32)

def sentences(text):
    return [p.strip() for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p.strip()]

def trim(s, thresh=0.01):
    nz = np.where(np.abs(s) > thresh)[0]
    if not len(nz): return s
    a, b = max(nz[0] - int(0.03 * SR), 0), min(nz[-1] + int(0.08 * SR), len(s))
    return s[a:b]

def main(slug):
    script = json.load(open(os.path.join(ROOT, "topics", slug, "script.json")))
    vcfg = script.get("voice", {})
    provider = PROVIDERS[os.environ.get("VOICE_PROVIDER", vcfg.get("provider", "kokoro"))]
    sentence_gap, scene_gap, lead = 0.22, 0.45, 0.3
    chunks, t = [np.zeros(int(lead * SR), np.float32)], lead
    scenes = []
    for i, sc in enumerate(script["scenes"]):
        start, words = t, []
        for sent in sentences(sc["say"]):
            audio, sr = provider(sent, vcfg)
            audio = trim(resample(audio, sr))
            dur = len(audio) / SR
            toks = sent.split()
            # word timings: proportional to character length (good enough for captions)
            weights = [len(w) + 2 for w in toks]
            total, acc = sum(weights), 0
            for w, wt in zip(toks, weights):
                words.append({"w": w, "s": round(t + dur * acc / total, 3), "e": round(t + dur * (acc + wt) / total, 3)})
                acc += wt
            chunks += [audio, np.zeros(int(sentence_gap * SR), np.float32)]
            t += dur + sentence_gap
        pad = scene_gap if i < len(script["scenes"]) - 1 else 1.6
        chunks.append(np.zeros(int(pad * SR), np.float32)); t += pad
        scenes.append({"start": round(start if i else 0, 3), "end": round(t, 3), "words": words})
        print(f"scene {i+1}: {t-start:.1f}s", file=sys.stderr)
    out = os.path.join(ROOT, "public", slug); os.makedirs(out, exist_ok=True)
    sf.write(os.path.join(out, "voice.wav"), np.concatenate(chunks), SR)
    json.dump(script, open(os.path.join(out, "script.json"), "w"), indent=1)
    json.dump({"duration": round(t, 3), "scenes": scenes}, open(os.path.join(out, "timing.json"), "w"), indent=1)
    print(f"total {t:.1f}s -> public/{slug}/", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1])
