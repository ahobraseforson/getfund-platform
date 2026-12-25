import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";
import { isDisposableEmail } from "./disposable-email";

describe("safeNext", () => {
  it.each([
    [undefined, "/app"],
    ["", "/app"],
    ["/app/matches?unlock=pro", "/app/matches?unlock=pro"],
    ["%2Fapp%2Ftracker", "/app/tracker"],
    ["https://evil.example/app", "/app"],
    ["//evil.example", "/app"],
    ["/\\evil.example", "/app"],
    ["javascript:alert(1)", "/app"],
    ["/auth/callback", "/app"],
    ["/signin", "/app"],
    ["/%0d%0aSet-Cookie:x=1", "/app"],
  ])("safeNext(%j) → %j", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe("isDisposableEmail", () => {
  it("flags throwaway domains and their subdomains, case-insensitively", () => {
    expect(isDisposableEmail("a@mailinator.com")).toBe(true);
    expect(isDisposableEmail("a@MAILINATOR.COM")).toBe(true);
    expect(isDisposableEmail("a@x.yopmail.com")).toBe(true);
  });
  it("allows normal domains", () => {
    expect(isDisposableEmail("founder@gmail.com")).toBe(false);
    expect(isDisposableEmail("ama@startup.com.gh")).toBe(false);
    expect(isDisposableEmail("not-an-email")).toBe(false);
  });
});
