import React from "react";
import { Audio, useVideoConfig } from "remotion";
import { duckedVolume, voiceRanges } from "./duck";

export const DuckedMusic: React.FC<{
  src: string;
  volume: number;
  voice: Array<{ startMs: number; endMs: number }> | undefined;
  offsetFrames?: number;
}> = ({ src, volume, voice, offsetFrames = 0 }) => {
  const { fps } = useVideoConfig();
  const ranges = React.useMemo(() => voiceRanges(voice, fps, offsetFrames), [voice, fps, offsetFrames]);
  return <Audio src={src} volume={(frame) => duckedVolume(frame, volume, ranges)} />;
};
