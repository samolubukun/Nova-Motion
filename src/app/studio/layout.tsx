"use client";

import * as React from "react";
import { Sidebar } from "@/components/shell/sidebar";
import { TopBar } from "@/components/shell/top-bar";
import { BottomTabBar } from "@/components/shell/bottom-tab-bar";
import { CommandPalette } from "@/components/shell/command-palette";
import { QueueDrawer } from "@/components/shell/queue-drawer";

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [commandOpen, setCommandOpen] = React.useState(false);

  return (
    <div className="min-h-dvh w-full bg-background text-foreground flex overflow-x-clip">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0 min-h-dvh">
        <TopBar onOpenCommand={() => setCommandOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 pb-20 md:p-6 md:pb-6 lg:p-8">
          <div className="mx-auto w-full max-w-page">{children}</div>
        </main>
      </div>

      <BottomTabBar />
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <QueueDrawer />
    </div>
  );
}
