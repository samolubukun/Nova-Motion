export interface VoiceRange {
  from: number;
  to: number;
}

/** Share of the normal music volume kept while someone is speaking. */
export const DUCK_LEVEL = 0.35;
const RAMP_FRAMES = 8;

/** Music volume at a frame: full between voice ranges, lowered (with a short ramp) during them. */
export function duckedVolume(frame: number, base: number, voice: VoiceRange[]): number {
  let distance = Infinity;
  for (const range of voice) {
    const d = frame < range.from ? range.from - frame : frame > range.to ? frame - range.to : 0;
    if (d < distance) distance = d;
    if (distance === 0) break;
  }
  const open = Math.min(1, distance / RAMP_FRAMES);
  return base * (DUCK_LEVEL + (1 - DUCK_LEVEL) * open);
}

export function voiceRanges(
  clips: Array<{ startMs: number; endMs: number }> | undefined,
  fps: number,
  offsetFrames = 0
): VoiceRange[] {
  return (clips ?? []).map((clip) => ({
    from: (clip.startMs * fps) / 1000 + offsetFrames,
    to: (clip.endMs * fps) / 1000 + offsetFrames,
  }));
}
