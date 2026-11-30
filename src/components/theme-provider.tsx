"use client";

import type { ReactNode } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Class-based theme provider. next-themes injects a tiny blocking script that
 * sets the `dark` class before paint, so there is no flash of the wrong theme.
 * Dark is the default when the visitor has no saved preference of their own.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      storageKey="matchday-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
