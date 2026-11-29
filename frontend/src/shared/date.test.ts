import { describe, expect, it } from "vitest";
import { uzbekDateTime } from "./date";

describe("live play restriction expiry", () => {
  it("shows Uzbek month names and rolls the day forward at Tashkent midnight", () => {
    expect(uzbekDateTime("2026-11-30T19:04:00Z")).toBe("2026-yil 1-dekabr, 00:04");
  });
});
