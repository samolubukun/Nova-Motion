export type Preset = {
  slug: string
  name: string
  image: string
  /** Camera direction added to the prompt. General adds nothing. */
  direction: string
}

function preset(slug: string, name: string, direction: string): Preset {
  return { slug, name, image: `/art/presets/${slug}.jpg`, direction }
}

export const presets: Preset[] = [
  preset("general", "General", ""),
  preset(
    "dolly-zoom",
    "Dolly Zoom",
    "Dolly zoom: the camera pulls back while zooming in, so the subject holds its size and the background stretches away."
  ),
  preset(
    "crash-zoom",
    "Crash Zoom",
    "Crash zoom: a sudden, very fast zoom into the subject's face, ending on a tight close-up."
  ),
  preset(
    "fpv-drone",
    "FPV Drone",
    "FPV drone shot: a fast, low, banking flight through the scene with a wide lens."
  ),
  preset(
    "360-orbit",
    "360 Orbit",
    "360 orbit: the camera circles the subject in one smooth, complete rotation."
  ),
  preset(
    "bullet-time",
    "Bullet Time",
    "Bullet time: the action freezes while the camera sweeps around it in slow motion."
  ),
  preset(
    "handheld",
    "Handheld",
    "Handheld camera: natural shake and small reframes, following the subject closely."
  ),
  preset(
    "whip-pan",
    "Whip Pan",
    "Whip pan: the camera snaps sideways with heavy motion blur to land on the subject."
  ),
  preset(
    "low-angle",
    "Low Angle",
    "Low angle: the camera sits near the ground looking up, slowly pushing in."
  ),
  preset(
    "timelapse",
    "Timelapse",
    "Timelapse: hours pass in seconds from a locked-off camera, with light and clouds racing."
  ),
  preset(
    "macro",
    "Macro",
    "Macro shot: an extreme close-up with very shallow depth of field and a slow focus pull."
  ),
  preset(
    "tracking",
    "Tracking",
    "Tracking shot: the camera travels alongside the subject at the same speed."
  ),
]

export const DEFAULT_PRESET = presets[0]

export function getPreset(slug: string) {
  return presets.find((candidate) => candidate.slug === slug)
}

export const trendingPresets = [
  "dolly-zoom",
  "fpv-drone",
  "bullet-time",
  "360-orbit",
  "handheld",
  "whip-pan",
].map((slug) => getPreset(slug)!)
