import { describe, expect, it } from "vitest";
import { parseSonioxMessage } from "./messages";

describe("parseSonioxMessage", () => {
  it("maps tokens to engine tokens, with Speaker labels as numbers", () => {
    const raw = JSON.stringify({
      tokens: [
        {
          text: " Bună",
          start_ms: 100,
          end_ms: 400,
          confidence: 0.9,
          is_final: true,
          speaker: "2",
          language: "ro",
        },
        {
          text: " ziua",
          start_ms: 400,
          end_ms: 700,
          confidence: 0.8,
          is_final: false,
        },
      ],
      final_audio_proc_ms: 400,
      total_audio_proc_ms: 700,
    });

    expect(parseSonioxMessage(raw)).toEqual({
      kind: "tokens",
      finished: false,
      tokens: [
        {
          kind: "word",
          text: " Bună",
          startMs: 100,
          endMs: 400,
          isFinal: true,
          speaker: 2,
        },
        {
          kind: "word",
          text: " ziua",
          startMs: 400,
          endMs: 700,
          isFinal: false,
          speaker: null,
        },
      ],
    });
  });

  it("turns <end> into an endpoint and drops <fin>", () => {
    const raw = JSON.stringify({
      tokens: [
        { text: "<end>", is_final: true },
        { text: "<fin>", is_final: true },
      ],
    });

    expect(parseSonioxMessage(raw)).toEqual({
      kind: "tokens",
      finished: false,
      tokens: [{ kind: "endpoint" }],
    });
  });

  it("recognises the end of a stream", () => {
    const raw = JSON.stringify({
      tokens: [],
      final_audio_proc_ms: 10,
      total_audio_proc_ms: 10,
      finished: true,
    });
    expect(parseSonioxMessage(raw)).toEqual({
      kind: "tokens",
      finished: true,
      tokens: [],
    });
  });

  it("recognises errors, including the 5-hour cap", () => {
    const raw = JSON.stringify({
      error_code: 413,
      error_type: "max_duration_reached",
      error_message: "Maximum duration reached",
      request_id: "r1",
    });

    expect(parseSonioxMessage(raw)).toEqual({
      kind: "error",
      code: 413,
      type: "max_duration_reached",
      message: "Maximum duration reached",
    });
  });

  it("recognises pong replies", () => {
    expect(parseSonioxMessage(JSON.stringify({ type: "pong", id: 3 }))).toEqual(
      { kind: "pong" },
    );
  });

  it("reports anything else as unknown instead of throwing", () => {
    expect(parseSonioxMessage("not json")).toEqual({ kind: "unknown" });
    expect(parseSonioxMessage(JSON.stringify({ something: 1 }))).toEqual({
      kind: "unknown",
    });
  });
});
