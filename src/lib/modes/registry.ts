export type ModeCategory =
  | "Explainers"
  | "Stories & Drama"
  | "Ads & Social"
  | "Stock & Motion";

export interface ModeDefinition {
  id: string;
  videoType: string;
  title: string;
  tagline: string;
  category: ModeCategory;
  ui: "form" | "chat";
  thumbnail: string;
  badge: string;
  badges: string[];
  paramsSummary: string;
  estCost: string;
  estMinutes: [number, number] | "varies";
}

export const MODE_CATEGORIES: ModeCategory[] = [
  "Explainers",
  "Stories & Drama",
  "Ads & Social",
  "Stock & Motion",
];

export const MODES: ModeDefinition[] = [
  {
    id: "stock-video",
    videoType: "StockVideo",
    title: "Stock Video Studio",
    tagline:
      "Sourcing stock video clips from Pexels, context-matched search keywords, background music & voiceover.",
    category: "Stock & Motion",
    ui: "form",
    thumbnail: "/thumbnails/stock-video.webp",
    badge: "Stock Video",
    badges: ["Pexels clips", "Voiceover"],
    paramsSummary: "Context Tags • Voiceover • Aspect Ratio • Audio Track",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "stock-image",
    videoType: "StockImage",
    title: "Stock Image Studio",
    tagline:
      "Sourcing stock images from Pixabay, animated Ken Burns pan/zoom motion, background audio & voiceover.",
    category: "Stock & Motion",
    ui: "form",
    thumbnail: "/thumbnails/stock-image.webp",
    badge: "Stock Image",
    badges: ["Pixabay images", "Ken Burns"],
    paramsSummary: "Prompt • Ken Burns Motion • Aspect Ratio • Voiceover",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "ai-storyboard",
    videoType: "AIStoryboardVideo",
    title: "AI Storyboard Studio",
    tagline:
      "Generates multi-scene narrative scripts, gpt-image-2 visual shot descriptions, and Deepgram voiceover audio.",
    category: "Stories & Drama",
    ui: "form",
    thumbnail: "/thumbnails/ai-storyboard.webp",
    badge: "AI Storyboard",
    badges: ["Multi-scene", "Voiceover"],
    paramsSummary: "Prompt • Topic • Aspect Ratio • Voiceover Style",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "text-to-video",
    videoType: "TextToVideo",
    title: "AI Text-to-Video Engine",
    tagline:
      "AI-generated B-roll clips from WaveSpeed Seedance + TTS voiceover. Supports multimodal image dropzone and @tag references.",
    category: "Ads & Social",
    ui: "chat",
    thumbnail: "/thumbnails/text-to-video-new.webp",
    badge: "Text To Video",
    badges: ["Seedance", "@tags"],
    paramsSummary: "Seedance Model • Multimodal @Tags • Aspect Ratio • Voiceover",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "microdrama",
    videoType: "MicroDrama",
    title: "MicroDrama Story Engine",
    tagline:
      "Full agentic pipeline — AI screenplay, character casting, storyboard frames, and Seedance I2V narrative clips.",
    category: "Stories & Drama",
    ui: "form",
    thumbnail: "/thumbnails/microdrama.webp",
    badge: "Micro Drama",
    badges: ["Screenplay", "Character sync"],
    paramsSummary: "Idea Script • Requirement • Aspect Ratio • Character Sync",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "ugc",
    videoType: "UGC",
    title: "AI UGC Studio",
    tagline:
      "AI UGC ad studio — script + up to 7 reference images (@image1 tag) → Veo / Grok / Seedance clips with native audio & WaveSpeed lip-sync.",
    category: "Ads & Social",
    ui: "chat",
    thumbnail: "/thumbnails/ugc-ad.webp",
    badge: "UGC Ad Studio",
    badges: ["Needs images", "Native audio", "Lip-sync"],
    paramsSummary: "Script • Multimodal Avatars • Lip-Sync • ElevenLabs Voice • 9:16 Aspect",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "agentic-video",
    videoType: "AgenticVideoGenerator",
    title: "Agentic Concept-to-Video",
    tagline:
      "End-to-end concept to screenplay, character casting, storyboard, AI scenes, audio, and platform-ready video.",
    category: "Stories & Drama",
    ui: "chat",
    thumbnail: "/thumbnails/agentic-video.webp",
    badge: "Agentic Video",
    badges: ["Agentic", "End-to-end"],
    paramsSummary: "Brief • Target Audience • Tone • CTA • Platform Preset",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "luma",
    videoType: "Luma",
    title: "Luma AI Ray 3.2 Studio",
    tagline:
      "Unified Ray 3.2 pipeline — text-to-video, image-to-video, loop, extend, video edit, reframe + TTS voiceover & kinetic captions.",
    category: "Stories & Drama",
    ui: "chat",
    thumbnail: "/thumbnails/luma-ray.webp",
    badge: "Luma Ray 3.2",
    badges: ["Ray 3.2", "Kinetic captions"],
    paramsSummary: "Prompt • Operation • Multi-Keyframe • Edit Strength • Resolution",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "vox-video",
    videoType: "VoxVideo",
    title: "Vox Paper-Collage Studio",
    tagline:
      "Vox-style paper-collage explainer — LLM beat map → Seedream collage posters → Seedance animated clips + TTS & music.",
    category: "Explainers",
    ui: "form",
    thumbnail: "/thumbnails/vox-explainer.webp",
    badge: "Vox Explainer",
    badges: ["Paper collage", "1080p"],
    paramsSummary: "Vox Theme • Story Arc • 1080p Resolution • ElevenLabs Voice",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "zack-d",
    videoType: "ZackDVideo",
    title: "Zack D Films 3D Shorts",
    tagline:
      "Zack D Films-style 3D curiosity shorts — curiosity-loop script → character turnaround sheets → keyframes → animated clips → impact zooms & transitions.",
    category: "Explainers",
    ui: "form",
    thumbnail: "/thumbnails/zack-d.webp",
    badge: "3D Curiosity Short",
    badges: ["3D shorts", "Impact zooms"],
    paramsSummary: "Curiosity Loop • Character Sheets • Impact Zooms • ElevenLabs Voice",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "comic-drama",
    videoType: "ComicDramaVideo",
    title: "AI Comic Drama Studio",
    tagline:
      "Comic & anime drama episodes — story plan → 4-view character sheets → first/last keyframe pairs → interpolated motion clips with dialogue subtitles.",
    category: "Stories & Drama",
    ui: "form",
    thumbnail: "/thumbnails/comic-drama.webp",
    badge: "Comic Drama",
    badges: ["4-view sheets", "Dialogue TTS"],
    paramsSummary: "Art Style • Storyboard Shots • Dialogue TTS • Comic Subtitles",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "stickman-explainer",
    videoType: "StickmanExplainerVideo",
    title: "Stickman Explainer Shorts",
    tagline:
      "Stickman-Studio-style educational shorts — viral hook storyboard → one stickman reference → reference-locked scene images → Ken Burns slideshow or animated clips.",
    category: "Explainers",
    ui: "form",
    thumbnail: "/thumbnails/stickman-explainer.webp",
    badge: "Stickman Explainer",
    badges: ["Character ref", "Budget option"],
    paramsSummary: "Hook Script • Character Ref • Slideshow / Animated • Narrator TTS",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "whiteboard",
    videoType: "WhiteboardVideo",
    title: "Whiteboard Animation Studio",
    tagline:
      "Storyboard-AI-style whiteboard animations — LLM scene breakdown → whiteboard line-art images → optional SAM3 Video segmentation → narrator TTS & music.",
    category: "Explainers",
    ui: "form",
    thumbnail: "/thumbnails/whiteboard.webp",
    badge: "Whiteboard",
    badges: ["Line-art", "SAM3 optional"],
    paramsSummary: "Topic • Director Script • Line-Art Images • SAM3 Segmentation • TTS",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "motion-graphics",
    videoType: "MotionGraphics",
    title: "Motion Graphics Studio",
    tagline:
      "Dynamic motion graphics, animated 3D bar/pie charts, infographics, and interactive UI component simulations.",
    category: "Stock & Motion",
    ui: "form",
    thumbnail: "/thumbnails/motion-graphics.webp",
    badge: "Motion Graphics",
    badges: ["Charts", "Infographics"],
    paramsSummary: "Chart Type • Data Points • Theme • Brand Palette • FPS",
    estCost: "varies",
    estMinutes: "varies",
  },
  {
    id: "typography-slideshow",
    videoType: "Explainer",
    title: "Typography & Slideshow Studio",
    tagline:
      "Grouped studio for Explainer, Social Media Reels, General, and Text Animation modes with step numbers & active word highlighting.",
    category: "Ads & Social",
    ui: "form",
    thumbnail: "/thumbnails/typography-slideshow-new.webp",
    badge: "Typography Slides",
    badges: ["4 sub-modes", "Word highlight"],
    paramsSummary: "Slide Style • Step Numbers • Brand Colors • Voiceover Engine",
    estCost: "varies",
    estMinutes: "varies",
  },
];

export function getModeById(id: string): ModeDefinition | undefined {
  return MODES.find((m) => m.id === id);
}

export function getModeByVideoType(videoType: string): ModeDefinition | undefined {
  return MODES.find((m) => m.videoType === videoType);
}
