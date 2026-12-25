import { describe, expect, it } from "vitest";
import { VerificationCheck, VerificationStatus, TrackerStage } from "./enums";

describe("shared enums", () => {
  it("has exactly the six human verification checks from decision D-08", () => {
    expect(VerificationCheck.values).toHaveLength(6);
    expect(VerificationCheck.schema.safeParse("application_url").success).toBe(true);
    expect(VerificationCheck.schema.safeParse("vibes").success).toBe(false);
  });

  it("keeps verification statuses in lifecycle order", () => {
    expect(VerificationStatus.values).toEqual([
      "unverified", "partially_verified", "verified", "needs_reverification",
    ]);
  });

  it("starts the tracker at 'saved'", () => {
    expect(TrackerStage.values[0]).toBe("saved");
  });
});
