"use client"

import { Toaster as SonnerToaster } from "sonner"

/**
 * App-wide toaster. The site has a single fixed dark theme, so no theme
 * provider (next-themes) is needed; the colours come from the CSS variables.
 */
export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "border-border bg-popover text-popover-foreground shadow-lg",
          description: "text-muted-foreground",
        },
      }}
    />
  )
}
