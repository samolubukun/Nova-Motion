"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clapperboard,
  FolderOpen,
  Home,
  Layers,
  Sparkles,
} from "lucide-react";

import { NAV_GROUPS } from "@/lib/nav";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type GroupSheetId = "create" | "studios" | null;

export function BottomTabBar() {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = React.useState<GroupSheetId>(null);

  const activeGroup = openGroup
    ? NAV_GROUPS.find((g) => g.id === openGroup)
    : undefined;

  const isCreateActive = pathname.startsWith("/studio/create");
  const isStudiosActive =
    pathname.startsWith("/studio/cinema") ||
    pathname.startsWith("/studio/lipsync") ||
    pathname.startsWith("/studio/marketing");
  const isPipelinesActive =
    pathname.startsWith("/studio/pipelines") ||
    pathname.startsWith("/studio/mode");
  const isLibraryActive = pathname.startsWith("/studio/library");
  const isHomeActive = pathname === "/studio";

  const tabClass = (active: boolean) =>
    cn(
      "flex flex-1 flex-col items-center justify-center gap-1 min-h-12 py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
      active ? "text-primary" : "text-muted-foreground hover:text-foreground"
    );

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex md:hidden items-center border-t border-border bg-panel/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <Link href="/studio" className={tabClass(isHomeActive)}>
          <Home className="size-5" />
          <span>Home</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpenGroup("create")}
          className={tabClass(isCreateActive)}
        >
          <Sparkles className="size-5" />
          <span>Create</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenGroup("studios")}
          className={tabClass(isStudiosActive)}
        >
          <Clapperboard className="size-5" />
          <span>Studios</span>
        </button>

        <Link href="/studio/pipelines" className={tabClass(isPipelinesActive)}>
          <Layers className="size-5" />
          <span>Pipelines</span>
        </Link>

        <Link href="/studio/library" className={tabClass(isLibraryActive)}>
          <FolderOpen className="size-5" />
          <span>Library</span>
        </Link>
      </nav>

      <Sheet
        open={openGroup !== null}
        onOpenChange={(open) => {
          if (!open) setOpenGroup(null);
        }}
      >
        <SheetContent side="bottom" className="max-h-[70dvh]">
          <SheetHeader>
            <SheetTitle>{activeGroup?.label}</SheetTitle>
          </SheetHeader>
          <div className="grid gap-1 p-3">
            {activeGroup?.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpenGroup(null)}
                  className="flex items-start gap-3 rounded-xl p-3 hover:bg-raised transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-card border border-border text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {item.label}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
