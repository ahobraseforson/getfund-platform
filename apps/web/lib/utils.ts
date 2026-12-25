import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Class merging that knows our design tokens, so a custom size like `text-h3`
 * correctly overrides a component default like `text-sm` (and isn't mistaken for a colour).
 * Keep these lists in sync with @theme in app/globals.css.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "lead", "stat", "eyebrow"],
      radius: ["panel"],
      shadow: ["card", "float", "glow"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
