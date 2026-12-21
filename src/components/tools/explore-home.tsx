"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Mic,
  Scissors,
  Volume2,
} from "lucide-react";

import { MODES } from "@/lib/modes/registry";
import { cn } from "@/lib/utils";
import { trendingPresets } from "@/lib/catalog/presets";
import { CINEMA_GENRES, MARKETING_FORMATS, genreImage, formatImage } from "@/lib/catalog/studios";
import { useJobs } from "@/lib/jobs/store";
import { hydrateGenerations } from "@/lib/jobs/generations-client";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

const CREATE_TOOLS = [
  {
    title: "Video",
    description: "Text-to-video, frame interpolation, and camera presets.",
    href: "/studio/create/video",
    icon: Film,
  },
  {
    title: "Edit Video",
    description: "Motion transfer and object swap on existing clips.",
    href: "/studio/create/video/edit",
    icon: Scissors,
  },
  {
    title: "Image",
    description: "Generate stills and edit with reference images.",
    href: "/studio/create/image",
    icon: ImageIcon,
  },
  {
    title: "Audio",
    description: "Voiceover and narration with ElevenLabs voices.",
    href: "/studio/create/audio",
    icon: Volume2,
  },
];

const GUIDED_STUDIOS = [
  {
    title: "Cinema Studio",
    description: "Direct camera format, lens, focal length, aperture, and lighting.",
    href: "/studio/cinema",
    image: "/art/studios/genres/noir.jpg",
    icon: Clapperboard,
  },
  {
    title: "Marketing Studio",
    description: "Turn 1–3 product photos into video ads across 6 formats.",
    href: "/studio/marketing",
    image: "/art/studios/formats/hyper-motion.jpg",
    icon: Megaphone,
  },
  {
    title: "Lipsync Studio",
    description: "Make any portrait speak with native audio or ElevenLabs TTS.",
    href: "/studio/lipsync",
    image: "/art/studios/genres/drama.jpg",
    icon: Mic,
  },
];

const FEATURED_PIPELINE_IDS = [
  "ugc",
  "whiteboard",
  "zack-d",
  "microdrama",
  "vox-video",
  "stickman-explainer",
];

const SHOWCASE = MODES.map((m) => m.thumbnail).filter(Boolean) as string[];
/** Alternate thumbnails between the two hero columns. */
function showcase(col: number) {
  return SHOWCASE.filter((_, i) => i % 2 === col).slice(0, 6);
}

export function ExploreHome() {
  const jobs = useJobs();
  const recentJobs = React.useMemo(() => jobs.slice(0, 6), [jobs]);
  const featuredPipelines = React.useMemo(
    () =>
      FEATURED_PIPELINE_IDS.map((id) => MODES.find((m) => m.id === id)).filter(
        (m): m is NonNullable<typeof m> => Boolean(m)
      ),
    []
  );

  React.useEffect(() => {
    void hydrateGenerations();
  }, []);

  return (
    <div className="space-y-10 pb-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-panel p-6 md:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[36%] gap-3 overflow-hidden px-4 lg:flex [mask-image:linear-gradient(to_right,transparent,black_35%),linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
        >
          {[0, 1].map((col) => (
            <div key={col} className="flex-1 overflow-hidden">
              <div className={cn("flex flex-col gap-3", col === 0 ? "showcase-up" : "showcase-down")}>
                {[...showcase(col), ...showcase(col)].map((src, i) => (
                  <div key={`${src}-${i}`} className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border">
                    <Image src={src} alt="" fill sizes="220px" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="relative z-10 max-w-2xl space-y-4 lg:max-w-[60%] xl:max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
            NovaMotion Studio
          </span>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground text-balance sm:text-3xl lg:text-4xl">
            From one line to a finished cut.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
            Run a full pipeline end to end, or direct every shot yourself. Same models, one library for everything you make.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild>
              <Link href="/studio/cinema">
                Direct a shot
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/studio/pipelines">
                <Layers className="size-4" />
                Run a pipeline
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Lane A: Create tools */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Shot by shot</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CREATE_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group rounded-xl border border-border bg-card p-5 space-y-3 hover:bg-raised/60 hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-panel border border-border text-primary">
                  <Icon className="size-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Lane B: One prompt -> finished video pipelines */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Prompt in, finished video out
          </h2>
          <Link
            href="/studio/pipelines"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            All {MODES.length} pipelines
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredPipelines.map((mode, index) => (
            <Link
              key={mode.id}
              href={`/studio/pipelines/${mode.id}`}
              className={cn(
                "group flex flex-col overflow-hidden rounded-xl border border-border bg-card hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                index === 0 && "lg:col-span-2 lg:row-span-2"
              )}
            >
              <div className={cn("relative w-full overflow-hidden bg-panel aspect-video", index === 0 && "lg:aspect-auto lg:min-h-[260px] lg:flex-1")}>
                <Image
                  src={mode.thumbnail}
                  alt={mode.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                  {mode.badge}
                </span>
              </div>
              <div className="p-4 space-y-1">
                <h3 className={cn("font-semibold text-foreground group-hover:text-primary transition-colors", index === 0 ? "text-base" : "text-sm")}>
                  {mode.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {mode.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Guided Studios */}
      <section className="space-y-4">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Guided studios</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {GUIDED_STUDIOS.map((studio) => {
            const Icon = studio.icon;
            return (
              <Link
                key={studio.href}
                href={studio.href}
                className="group relative overflow-hidden rounded-xl border border-border bg-card hover:border-primary/40 transition-colors"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-panel">
                  <Image
                    src={studio.image}
                    alt={studio.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent" />
                </div>
                <div className="p-4 space-y-1">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-primary" />
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {studio.title}
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {studio.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trending presets */}
      <section className="space-y-4">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          Trending camera presets
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {trendingPresets.map((preset) => (
            <Link
              key={preset.slug}
              href={`/studio/create/video?preset=${preset.slug}`}
              className="group overflow-hidden rounded-xl border border-border bg-card hover:border-primary/40 transition-colors"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-panel">
                <Image
                  src={preset.image}
                  alt={preset.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 180px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="p-2.5 text-xs font-medium text-foreground truncate">
                {preset.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Cinema genres */}
      <section className="space-y-4">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Cinema genres</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {CINEMA_GENRES.filter((g) => g.id !== "general").slice(0, 6).map((genre) => (
            <Link
              key={genre.id}
              href={`/studio/cinema?genre=${genre.id}`}
              className="group overflow-hidden rounded-xl border border-border bg-card hover:border-primary/40 transition-colors"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-panel">
                <Image
                  src={genreImage(genre.id)}
                  alt={genre.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 180px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="p-2.5 text-xs font-medium text-foreground truncate">{genre.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Ad formats */}
      <section className="space-y-4">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Marketing ad formats</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {MARKETING_FORMATS.map((fmt) => (
            <Link
              key={fmt.id}
              href={`/studio/marketing?format=${fmt.id}`}
              className="group overflow-hidden rounded-xl border border-border bg-card hover:border-primary/40 transition-colors"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-panel">
                <Image
                  src={formatImage(fmt.id)}
                  alt={fmt.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 180px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="p-2.5 text-xs font-medium text-foreground truncate">{fmt.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Continue row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Continue</h2>
          <Link
            href="/studio/library"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open Library
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {recentJobs.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <Film />
              </EmptyMedia>
              <EmptyTitle>Your reel starts here</EmptyTitle>
              <EmptyDescription>
                Start with Video Studio, direct a shot in Cinema, or launch any automated Pipeline.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {recentJobs.map((job) => (
              <Link
                key={job.id}
                href="/studio/library"
                className="rounded-xl border border-border bg-card p-3 space-y-1.5 hover:border-primary/40 transition-colors"
              >
                <p className="text-xs font-medium text-foreground truncate">{job.title}</p>
                <p className="text-[11px] font-mono text-muted-foreground truncate">
                  {job.kind} · {job.status}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
