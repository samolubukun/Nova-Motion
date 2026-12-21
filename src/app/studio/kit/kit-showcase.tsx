"use client";

import * as React from "react";
import { Bold, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PhaseRail } from "@/components/studio-ui/phase-rail";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function KitShowcase() {
  const [sliderVal, setSliderVal] = React.useState([40]);
  const [switched, setSwitched] = React.useState(true);
  const [toggled, setToggled] = React.useState(false);

  return (
    <div className="space-y-10 pb-16">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          UI Primitive Kit
        </h1>
        <p className="text-sm text-muted-foreground">
          Development-only preview of Nova Motion design tokens and Radix primitives.
        </p>
      </div>

      {/* Tokens */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Tokens</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
          <div className="rounded-xl border border-border bg-background p-4 text-xs">bg-background</div>
          <div className="rounded-xl border border-border bg-panel p-4 text-xs text-soft">bg-panel</div>
          <div className="rounded-xl border border-border bg-card p-4 text-xs">bg-card</div>
          <div className="rounded-xl border border-border bg-raised p-4 text-xs">bg-raised</div>
          <div className="rounded-xl bg-primary p-4 text-xs text-primary-foreground font-medium">bg-primary</div>
          <div className="rounded-xl bg-accent p-4 text-xs text-accent-foreground font-medium">bg-accent</div>
        </div>
      </section>

      <Separator />

      {/* Buttons */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Pipeline phase rail</h2>
        <div className="max-w-md space-y-4 rounded-xl border border-border bg-card p-4">
          <PhaseRail progress={8} status="running" />
          <PhaseRail progress={52} status="running" />
          <PhaseRail progress={90} status="running" />
          <PhaseRail progress={100} status="completed" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Buttons & Toast</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => toast("hi", { description: "Sonner toast works." })}>
            Primary (Toast)
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <Separator />

      {/* Overlays */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Dialog, Sheet, Popover, Menu, Tooltip</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Dialog Example</DialogTitle>
                <DialogDescription>Press Escape to close and return focus.</DialogDescription>
              </DialogHeader>
              <Input placeholder="Focusable input..." />
              <DialogFooter>
                <Button variant="secondary">Cancel</Button>
                <Button>Confirm</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open Sheet</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Sheet Example</SheetTitle>
                <SheetDescription>Slide-over panel using Nova tokens.</SheetDescription>
              </SheetHeader>
              <div className="p-5 text-sm text-muted-foreground">Sheet body content.</div>
            </SheetContent>
          </Sheet>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Open Popover</Button>
            </PopoverTrigger>
            <PopoverContent>
              <p className="text-sm font-medium">Popover</p>
              <p className="text-xs text-muted-foreground mt-1">Anchored floating panel.</p>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Dropdown Menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Copy prompt</DropdownMenuItem>
              <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary">Hover Tooltip</Button>
            </TooltipTrigger>
            <TooltipContent>Tooltip content</TooltipContent>
          </Tooltip>
        </div>
      </section>

      <Separator />

      {/* Controls */}
      <section className="space-y-4 max-w-md">
        <h2 className="text-sm font-semibold text-foreground">Tabs, Slider, Switch, Toggle</h2>
        <Tabs defaultValue="create">
          <TabsList>
            <TabsTrigger value="create">Create</TabsTrigger>
            <TabsTrigger value="edit">Edit</TabsTrigger>
          </TabsList>
          <TabsContent value="create" className="pt-2 text-sm text-muted-foreground">
            Create tab panel.
          </TabsContent>
          <TabsContent value="edit" className="pt-2 text-sm text-muted-foreground">
            Edit tab panel.
          </TabsContent>
        </Tabs>

        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Slider</span>
            <span className="font-mono tabular-nums">{sliderVal[0]}%</span>
          </div>
          <Slider value={sliderVal} onValueChange={setSliderVal} max={100} step={1} />
        </div>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={switched} onCheckedChange={setSwitched} />
            <span>Switch ({switched ? "On" : "Off"})</span>
          </label>

          <Toggle
            variant="outline"
            pressed={toggled}
            onPressedChange={setToggled}
            aria-label="Toggle bold"
          >
            <Bold className="size-4" />
            <span>Toggle</span>
          </Toggle>
        </div>
      </section>

      <Separator />

      {/* Loading & Empty & ScrollArea */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Skeleton, Spinner & ScrollArea</h2>
          <div className="flex items-center gap-3">
            <Spinner />
            <span className="text-xs text-muted-foreground">Loading state</span>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <ScrollArea className="h-28 rounded-xl border border-border bg-panel p-3">
            <div className="space-y-2 text-xs text-muted-foreground">
              {Array.from({ length: 12 }, (_, i) => (
                <p key={i}>Scrollable row {i + 1}</p>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Empty</h2>
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <Sparkles />
              </EmptyMedia>
              <EmptyTitle>No generations yet</EmptyTitle>
              <EmptyDescription>
                Enter a prompt below to create your first image or video.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </section>
    </div>
  );
}
