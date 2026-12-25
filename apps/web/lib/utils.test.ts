import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("lets a custom type-scale size override a default size", () => {
    expect(cn("text-sm font-medium", "text-h3")).toBe("font-medium text-h3");
    expect(cn("text-sm", "text-stat")).toBe("text-stat");
  });

  it("keeps a custom size alongside a colour", () => {
    expect(cn("text-h2", "text-muted-foreground")).toBe("text-h2 text-muted-foreground");
  });

  it("merges custom radius and shadow tokens", () => {
    expect(cn("rounded-xl", "rounded-panel")).toBe("rounded-panel");
    expect(cn("shadow-sm", "shadow-float")).toBe("shadow-float");
  });
});
