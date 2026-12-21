import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { StudioProvider } from "@/lib/studio-store";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Applies the saved theme before first paint so there is no flash. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("nm-theme")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}`;

export const metadata: Metadata = {
  title: "Novamotion - AI Video Generation Studio",
  description: "Next-gen AI Storyboards, Motion Graphics, Explainer & Stock Video Engine",
  icons: {
    icon: "/novamotion.png",
    shortcut: "/novamotion.png",
    apple: "/novamotion.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased bg-background text-foreground min-h-dvh`}
      >
        <StudioProvider>
          {children}
          <Toaster position="bottom-right" />
        </StudioProvider>
      </body>
    </html>
  );
}
