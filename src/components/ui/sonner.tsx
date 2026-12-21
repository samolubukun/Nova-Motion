"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "bg-card text-foreground border border-border rounded-xl shadow-[var(--composer-shadow)]",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-raised text-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
