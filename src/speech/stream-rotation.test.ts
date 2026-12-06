import { describe, expect, it } from "vitest";
import {
  decideRotation,
  HARD_ROTATE_AFTER_MS,
  SOFT_ROTATE_AFTER_MS,
} from "./stream-rotation";

const MIN = 60_000;

describe("decideRotation", () => {
  it("leaves margin before Soniox's 300-minute cap", () => {
    expect(SOFT_ROTATE_AFTER_MS).toBe(280 * MIN);
    expect(HARD_ROTATE_AFTER_MS).toBe(290 * MIN);
  });

  it("continues early in the stream, even at an endpoint", () => {
    expect(
      decideRotation({ audioElapsedMs: 100 * MIN, atEndpoint: true }),
    ).toBe("continue");
  });

  it("waits for a pause in speech once past the soft limit", () => {
    expect(
      decideRotation({ audioElapsedMs: 281 * MIN, atEndpoint: false }),
    ).toBe("continue");
    expect(
      decideRotation({ audioElapsedMs: 281 * MIN, atEndpoint: true }),
    ).toBe("rotate");
  });

  it("rotates regardless once past the hard limit", () => {
    expect(
      decideRotation({ audioElapsedMs: 290 * MIN, atEndpoint: false }),
    ).toBe("rotate");
  });
});
