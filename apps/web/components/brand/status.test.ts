import { describe, expect, it } from "vitest";
import { ExpirationStatus, VerificationStatus } from "@tvn/shared";
import { expirationDisplay, formatVerifiedOn, verificationDisplay } from "./status";

describe("status display rules", () => {
  it("covers every verification status", () => {
    for (const s of VerificationStatus.values) expect(verificationDisplay[s]).toBeDefined();
  });

  it("never labels anything but 'verified' as Verified (PRD §6.4)", () => {
    for (const s of VerificationStatus.values) {
      if (s !== "verified") expect(verificationDisplay[s].label.startsWith("Verified")).toBe(false);
    }
    expect(verificationDisplay.verified.tone).toBe("success");
  });

  it("labels partially verified listings as unverified with a warning", () => {
    expect(verificationDisplay.partially_verified.label).toMatch(/unverified/i);
    expect(verificationDisplay.partially_verified.tone).toBe("warning");
  });

  it("covers every expiration status and shows expired as Closed", () => {
    for (const s of ExpirationStatus.values) expect(expirationDisplay[s]).toBeDefined();
    expect(expirationDisplay.expired.label).toBe("Closed");
  });

  it("formats verified dates in Accra time", () => {
    expect(formatVerifiedOn(new Date("2026-12-24T23:30:00Z"))).toBe("24 Dec 2026");
  });
});
