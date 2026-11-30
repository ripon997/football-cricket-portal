"use client"

import { useTheme } from "next-themes"
import { Toaster as SonnerToaster } from "sonner"

/** App-wide toaster; colours come from the theme tokens. */
export function Toaster() {
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === "light" ? "light" : "dark"

  return (
    <SonnerToaster
      theme={theme}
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
