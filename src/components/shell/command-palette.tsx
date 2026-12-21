"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";

import { NAV_GROUPS } from "@/lib/nav";
import { MODES } from "@/lib/modes/registry";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search tools, studios, or pipeline modes..." />
      <CommandList>
        <CommandEmpty>No matching tools or modes found.</CommandEmpty>

        {NAV_GROUPS.map((group) => (
          <CommandGroup key={group.id} heading={group.label}>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  value={`${group.label} ${item.label} ${item.description}`}
                  onSelect={() => navigate(item.href)}
                >
                  <Icon className="text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}

        <CommandSeparator />

        <CommandGroup heading="Pipeline Modes">
          {MODES.map((mode) => (
            <CommandItem
              key={mode.id}
              value={`${mode.title} ${mode.id} ${mode.category} ${mode.tagline}`}
              onSelect={() => navigate(`/studio/pipelines/${mode.id}`)}
            >
              <Layers className="text-muted-foreground" />
              <span className="truncate">{mode.title}</span>
              <span className="ml-auto text-[11px] text-muted-foreground shrink-0">
                {mode.category}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
