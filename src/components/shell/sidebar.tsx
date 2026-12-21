"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { NAV_GROUPS, recentModes } from "@/lib/nav";
import { getModeById } from "@/lib/modes/registry";
import { useStudio } from "@/lib/studio-store";
import { NavLink } from "@/components/nav-link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "nm_sidebar_collapsed";

export function Sidebar() {
  const { activeTaskCount, setIsDrawerOpen } = useStudio();
  const [collapsed, setCollapsed] = React.useState(false);
  const [recents, setRecents] = React.useState<string[]>([]);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COLLAPSE_KEY);
      if (saved === "1") {
        setCollapsed(true);
      } else if (saved === "0") {
        setCollapsed(false);
      } else if (window.innerWidth < 1280) {
        setCollapsed(true);
      }
    } catch {
      if (window.innerWidth < 1280) setCollapsed(true);
    }
    setRecents(recentModes());
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };

  const recentItems = recents
    .map((id) => getModeById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <aside
      data-collapsed={collapsed ? "true" : "false"}
      className={cn(
        "hidden md:flex flex-col shrink-0 h-dvh sticky top-0 bg-panel border-r border-border transition-[width] duration-200 z-30",
        collapsed ? "w-16" : "w-[232px]"
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-border shrink-0",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link
          href="/studio"
          className="flex items-center gap-2.5 min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <div className="relative size-8 rounded-lg overflow-hidden shrink-0 border border-border">
            <Image
              src="/novamotion.png"
              alt="NovaMotion logo"
              fill
              sizes="32px"
              className="object-cover"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block font-heading font-bold text-sm tracking-tight text-foreground truncate">
                Nova<span className="text-accent-ink">Motion</span>
              </span>
              <span className="block text-[10px] font-mono text-muted-foreground tracking-wider uppercase">
                Studio
              </span>
            </div>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-raised transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav
        aria-label="Studio navigation"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
      >
        {/* Home / Explore */}
        <div>
          <SidebarItem
            href="/studio"
            label="Explore"
            icon={Home}
            collapsed={collapsed}
            exact
          />
        </div>

        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <SidebarItem
                  key={item.id}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  collapsed={collapsed}
                  exact={item.exact}
                />
              ))}
            </div>

            {group.id === "pipelines" && !collapsed && recentItems.length > 0 && (
              <div className="pt-1 pl-3 space-y-0.5">
                {recentItems.map((mode) => (
                  <NavLink
                    key={mode.id}
                    href={`/studio/pipelines/${mode.id}`}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-raised transition-colors data-[active]:bg-raised data-[active]:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 truncate"
                  >
                    <span className="truncate">{mode.title.replace(" Studio", "")}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Bottom controls */}
      <div className="p-2.5 border-t border-border space-y-2 shrink-0">
        {collapsed && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label="Expand sidebar"
                className="flex w-full h-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-raised transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <PanelLeftOpen className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        )}

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label={`Open job queue (${activeTaskCount} active)`}
          className={cn(
            "w-full flex items-center rounded-lg border border-border bg-card hover:bg-raised transition-colors text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            collapsed ? "justify-center h-10 p-0" : "justify-between px-3 py-2"
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Activity
              className={cn(
                "size-4 shrink-0",
                activeTaskCount > 0 ? "text-primary" : "text-muted-foreground"
              )}
            />
            {!collapsed && (
              <span className="text-xs font-medium text-foreground truncate">
                Queue
              </span>
            )}
          </span>
          {!collapsed && (
            <span
              className={cn(
                "text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md",
                activeTaskCount > 0
                  ? "bg-primary/15 text-primary"
                  : "bg-raised text-muted-foreground"
              )}
            >
              {activeTaskCount}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}

function SidebarItem({
  href,
  label,
  icon: Icon,
  collapsed,
  exact = false,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  collapsed: boolean;
  exact?: boolean;
}) {
  const link = (
    <NavLink
      href={href}
      exact={exact}
      className={cn(
        "flex items-center rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-raised data-[active]:bg-raised data-[active]:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        collapsed ? "justify-center h-10 w-10 mx-auto" : "gap-2.5 px-2.5 py-2"
      )}
    >
      <Icon className="size-4 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
