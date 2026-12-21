/**
 * The studios: workspaces built for one job each. Every option a studio
 * offers lives here with the direction it adds to the prompt, so the forms,
 * the validation and the tasks read the same lists. Their models and prices
 * are in `lib/catalog.ts`.
 */

export const STUDIOS = [
  {
    slug: "cinema",
    name: "Cinema Studio",
    tab: "Cinema",
    description:
      "Direct the shot like a film set: pick the camera, lens, light and movement",
    image: "/art/studios/genres/noir.jpg",
  },
  {
    slug: "lipsync",
    name: "Lipsync Studio",
    tab: "Lipsync",
    description: "Make any portrait talk: add a face, write the line, choose the voice",
    image: "/art/studios/genres/drama.jpg",
  },
  {
    slug: "marketing",
    name: "Marketing Studio",
    tab: "Marketing",
    description: "Turn a product photo into a video ad, from UGC to a TV spot",
    image: "/art/studios/formats/hyper-motion.jpg",
  },
] as const

export type StudioSlug = (typeof STUDIOS)[number]["slug"]

/** One pick in a studio control. An empty direction leaves it to the model. */
export type Choice = { id: string; name: string; direction: string }

export function findChoice<T extends Choice>(choices: readonly T[], id: unknown) {
  return choices.find((choice) => choice.id === id)
}

// --------------------------------------------------------------- cinema

/** The still each genre is shown with. */
export function genreImage(id: string) {
  return `/art/studios/genres/${id}.jpg`
}

export const CINEMA_GENRES: readonly Choice[] = [
  { id: "general", name: "General", direction: "" },
  {
    id: "action",
    name: "Action",
    direction: "Action: kinetic and urgent, with hard momentum and impact.",
  },
  {
    id: "epic",
    name: "Epic",
    direction: "Epic: vast scale, slow grandeur and awe.",
  },
  {
    id: "drama",
    name: "Drama",
    direction: "Drama: restrained and intimate, performance first.",
  },
  {
    id: "comedy",
    name: "Comedy",
    direction: "Comedy: bright, light on its feet, with clean comic timing.",
  },
  {
    id: "horror",
    name: "Horror",
    direction: "Horror: dread and unease, deep shadow and negative space.",
  },
  {
    id: "noir",
    name: "Noir",
    direction: "Film noir: hard contrast, pools of light, smoke and moral weight.",
  },
]

export const CINEMA_CAMERAS: readonly Choice[] = [
  {
    id: "digital",
    name: "Digital cinema",
    direction: "Shot on a modern digital cinema camera: clean, wide dynamic range.",
  },
  {
    id: "35mm",
    name: "35mm film",
    direction: "Shot on 35mm film: fine grain and rich, organic colour.",
  },
  {
    id: "16mm",
    name: "16mm film",
    direction: "Shot on 16mm film: heavy grain, soft edges, raw texture.",
  },
  {
    id: "8mm",
    name: "8mm film",
    direction: "Shot on 8mm film: coarse grain, light leaks, a home-movie feel.",
  },
  {
    id: "dv",
    name: "DV camcorder",
    direction: "Shot on a DV camcorder: interlaced, blown highlights, a 2000s video look.",
  },
]

export const CINEMA_LENSES: readonly Choice[] = [
  { id: "auto", name: "Auto", direction: "" },
  {
    id: "spherical",
    name: "Clean spherical",
    direction: "Clean spherical lens: sharp and neutral, with no distortion.",
  },
  {
    id: "anamorphic",
    name: "Anamorphic",
    direction: "Anamorphic lens: oval bokeh and horizontal flares.",
  },
  {
    id: "vintage",
    name: "Vintage",
    direction: "Vintage lens: soft halation, low contrast and gentle haze.",
  },
  {
    id: "macro",
    name: "Macro",
    direction: "Macro lens: extreme close focus on small detail.",
  },
]

export const CINEMA_FOCALS: readonly Choice[] = [
  { id: "auto", name: "Auto", direction: "" },
  { id: "14", name: "14mm", direction: "14mm ultra-wide focal length." },
  { id: "24", name: "24mm", direction: "24mm wide focal length." },
  { id: "35", name: "35mm", direction: "35mm focal length." },
  { id: "50", name: "50mm", direction: "50mm focal length." },
  { id: "85", name: "85mm", direction: "85mm portrait focal length." },
]

export const CINEMA_APERTURES: readonly Choice[] = [
  { id: "auto", name: "Auto", direction: "" },
  {
    id: "wide",
    name: "f/1.4 wide open",
    direction: "f/1.4: very shallow depth of field, the background melts away.",
  },
  {
    id: "moderate",
    name: "f/4 moderate",
    direction: "f/4: moderate depth of field.",
  },
  {
    id: "deep",
    name: "f/11 deep focus",
    direction: "f/11: deep focus, sharp from foreground to background.",
  },
]

export const CINEMA_MOVEMENTS: readonly Choice[] = [
  { id: "auto", name: "Auto", direction: "" },
  {
    id: "static",
    name: "Locked off",
    direction: "The camera is locked off on a tripod and does not move.",
  },
  {
    id: "push-in",
    name: "Slow push-in",
    direction: "The camera pushes in slowly and steadily on the subject.",
  },
  {
    id: "steadicam",
    name: "Steadicam glide",
    direction: "A smooth Steadicam glide that follows the subject.",
  },
  {
    id: "handheld",
    name: "Handheld",
    direction: "Handheld documentary camera: natural shake and quick reframes.",
  },
  {
    id: "crane",
    name: "Crane rise",
    direction: "A crane shot that rises to reveal the scale of the scene.",
  },
  {
    id: "one-take",
    name: "One take",
    direction: "One continuous take with no cuts, the camera moving through the scene.",
  },
]

export const CINEMA_LIGHTING: readonly Choice[] = [
  { id: "auto", name: "Auto", direction: "" },
  {
    id: "soft",
    name: "Soft key",
    direction: "Soft, flattering key light with gentle fill.",
  },
  {
    id: "top",
    name: "Top light",
    direction: "A hard top light that falls off into darkness.",
  },
  {
    id: "backlit",
    name: "Backlit",
    direction: "Strong backlight that rims the subject against the source.",
  },
  {
    id: "window",
    name: "Window light",
    direction: "Natural light from a window on one side of the frame.",
  },
  {
    id: "practicals",
    name: "Practicals",
    direction: "Lit only by practical sources in the scene: lamps, screens, neon.",
  },
  {
    id: "silhouette",
    name: "Silhouette",
    direction: "The subject is a silhouette against a bright background.",
  },
]

/** The steps of a cinema shot, in order, as the task reports them. */
export const CINEMA_STEPS = [
  "Writing the shot",
  "Generating your video",
  "Saving",
] as const

// -------------------------------------------------------------- lipsync

export type LipsyncVoice = Choice & {
  tone: string
  /** Gradient stops of the voice's card, so voices are told apart at a glance. */
  colors: readonly [string, string]
}

export const LIPSYNC_VOICES: readonly LipsyncVoice[] = [
  {
    id: "auto",
    name: "Match the face",
    tone: "Fits how they look",
    direction: "a voice that fits how they look",
    colors: ["#c8f03c", "#3e6b00"],
  },
  {
    id: "warm",
    name: "Warm woman",
    tone: "Female, low and warm",
    direction: "a warm, low female voice",
    colors: ["#ff9a5a", "#b0324b"],
  },
  {
    id: "bright",
    name: "Bright woman",
    tone: "Female, youthful",
    direction: "a bright, youthful female voice",
    colors: ["#7ad7ff", "#3559c7"],
  },
  {
    id: "deep",
    name: "Deep man",
    tone: "Male, resonant",
    direction: "a deep, resonant male voice",
    colors: ["#8c7bff", "#2b1e6e"],
  },
  {
    id: "friendly",
    name: "Friendly man",
    tone: "Male, easygoing",
    direction: "a friendly, easygoing male voice",
    colors: ["#5be0a6", "#146b5a"],
  },
]

export const LIPSYNC_DELIVERIES: readonly Choice[] = [
  { id: "natural", name: "Natural", direction: "naturally, as in conversation" },
  { id: "excited", name: "Excited", direction: "with excitement and energy" },
  { id: "calm", name: "Calm", direction: "calmly and slowly" },
  { id: "intense", name: "Intense", direction: "with quiet intensity" },
  { id: "whisper", name: "Whisper", direction: "in a close whisper" },
]

/** How much script fits in a second of speech. */
export const LIPSYNC_CHARS_PER_SECOND = 15

/** The longest script a clip of this length can speak. */
export function lipsyncMaxChars(duration: number) {
  return duration * LIPSYNC_CHARS_PER_SECOND
}

// ------------------------------------------------------------ marketing

export type AdFormat = Choice & { description: string }

export const MARKETING_FORMATS: readonly AdFormat[] = [
  {
    id: "ugc",
    name: "UGC",
    description: "Creator to camera",
    direction:
      "UGC AD. A creator films themselves on a phone, holding and using the product while talking to the camera. Casual, real setting, natural light, authentic and unpolished.",
  },
  {
    id: "unboxing",
    name: "Unboxing",
    description: "Hands open the box",
    direction:
      "UNBOXING AD. Hands open the packaging on a clean surface and reveal the product, turning it to show its details. Top-down and close angles, satisfying sounds.",
  },
  {
    id: "hyper-motion",
    name: "Hyper motion",
    description: "Fast, bold moves",
    direction:
      "HYPER MOTION AD. The product is the hero of fast, bold camera moves: whip orbits, crash zooms, splashes and particles, cut to a driving beat.",
  },
  {
    id: "tv-spot",
    name: "TV spot",
    description: "Polished commercial",
    direction:
      "TV SPOT. A polished broadcast commercial: a short story in which the product solves the moment, cinematic light, ending on a clean hero shot of the product.",
  },
  {
    id: "tutorial",
    name: "Tutorial",
    description: "Shown step by step",
    direction:
      "TUTORIAL AD. A person shows how to use the product step by step, with clear close-ups of each step and the result at the end.",
  },
  {
    id: "product-shot",
    name: "Product shot",
    description: "Studio hero shot",
    direction:
      "PRODUCT SHOT. A studio hero shot: the product alone on a set that suits it, slow precise camera movement, perfect light and reflections.",
  },
]

/** The still each ad format is shown with. */
export function formatImage(id: string) {
  return `/art/studios/formats/${id}.jpg`
}

export function getAdFormat(id: unknown) {
  return MARKETING_FORMATS.find((format) => format.id === id)
}

export const MARKETING_MAX_PRODUCTS = 3
export const MARKETING_ASPECT_RATIOS = ["9:16", "1:1", "16:9"] as const

/** The steps of an ad, in order, as the task reports them. */
export const MARKETING_STEPS = [
  "Studying your product",
  "Generating your ad",
  "Saving",
] as const
