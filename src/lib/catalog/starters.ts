/**
 * One-click starter prompts for the empty state of each tool. Concrete and
 * specific on purpose: a vivid example teaches what a good prompt looks like
 * and removes the blank-box problem.
 */
export const STARTERS = {
  video: [
    "A lone astronaut walks across a red desert at dusk, slow dolly in, dust drifting past the lens",
    "A barista pours latte art in a sunlit cafe, macro shot, steam curling in warm morning light",
    "Neon-lit Tokyo alley in the rain, a cyclist rides past, reflections on wet asphalt",
  ],
  image: [
    "A glass perfume bottle on black marble, soft rim light, product photography",
    "A cozy reading nook with a rainy window at golden hour, cinematic, shallow depth of field",
    "A retro-futuristic city skyline at sunset, painterly, bold color palette",
  ],
  audio: [
    "Welcome to the show. Today we are breaking down how one prompt becomes a finished video.",
    "In a world where every second counts, a single idea can change everything.",
    "Hey, it's me. Quick update: the launch is moving to Friday, and honestly, I couldn't be more excited.",
  ],
  cinema: [
    "A detective lights a cigarette under a flickering streetlamp, steam rising from a grate",
    "A runner crests a mountain ridge at sunrise as the camera cranes up to reveal the valley",
    "Two strangers lock eyes across a crowded train carriage, the world blurring around them",
  ],
  marketing: [
    "Clean, premium feel. Slow rotation on a seamless background with soft studio light.",
    "Energetic and playful. Quick cuts, bright colors, product hero at the end.",
    "Cozy lifestyle setting, warm natural light, hands using the product naturally.",
  ],
  lipsync: [
    "Hi, I'm so glad you're here. Let me show you something I've been working on.",
    "Three things you need to know before you start. Number one: keep it simple.",
    "Thanks for watching, and don't forget to subscribe for more.",
  ],
} as const;

export type StarterKind = keyof typeof STARTERS;
