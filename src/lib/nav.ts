import {
  Clapperboard,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Mic,
  Scissors,
  Volume2,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  /** Active only on this exact path (its sibling lives beneath it). */
  exact?: boolean;
}

export interface NavGroup {
  id: "create" | "studios" | "pipelines" | "library";
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "create",
    label: "Create",
    items: [
      {
        id: "video",
        label: "Video",
        href: "/studio/create/video",
        exact: true,
        icon: Film,
        description: "Generate video clips from text, frames, and camera presets.",
      },
      {
        id: "video-edit",
        label: "Edit Video",
        href: "/studio/create/video/edit",
        icon: Scissors,
        description: "Motion transfer and object swap on existing clips.",
      },
      {
        id: "image",
        label: "Image",
        href: "/studio/create/image",
        icon: ImageIcon,
        description: "Generate and edit images with reference control.",
      },
      {
        id: "audio",
        label: "Audio",
        href: "/studio/create/audio",
        icon: Volume2,
        description: "Voiceover and text-to-speech with ElevenLabs voices.",
      },
    ],
  },
  {
    id: "studios",
    label: "Studios",
    items: [
      {
        id: "cinema",
        label: "Cinema",
        href: "/studio/cinema",
        icon: Clapperboard,
        description: "Guided camera rig, lens, lighting, and genre shot studio.",
      },
      {
        id: "lipsync",
        label: "Lipsync",
        href: "/studio/lipsync",
        icon: Mic,
        description: "Turn a portrait and script into a talking video.",
      },
      {
        id: "marketing",
        label: "Marketing",
        href: "/studio/marketing",
        icon: Megaphone,
        description: "Product ads from reference images across 6 formats.",
      },
    ],
  },
  {
    id: "pipelines",
    label: "Pipelines",
    items: [
      {
        id: "pipelines-hub",
        label: "Pipelines",
        href: "/studio/pipelines",
        icon: Layers,
        description: "15 automated one-prompt video generation pipelines.",
      },
    ],
  },
  {
    id: "library",
    label: "Library",
    items: [
      {
        id: "library",
        label: "Library",
        href: "/studio/library",
        icon: FolderOpen,
        description: "All outputs from tools, studios, and pipelines.",
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const RECENT_MODES_KEY = "nm_recent_modes";
const MAX_RECENT_MODES = 3;

export function recentModes(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_MODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .slice(0, MAX_RECENT_MODES);
  } catch {
    return [];
  }
}

export function recordRecentMode(modeId: string): void {
  if (typeof window === "undefined" || !modeId) return;
  try {
    const current = recentModes().filter((id) => id !== modeId);
    const next = [modeId, ...current].slice(0, MAX_RECENT_MODES);
    window.localStorage.setItem(RECENT_MODES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors (e.g. private browsing quota)
  }
}
