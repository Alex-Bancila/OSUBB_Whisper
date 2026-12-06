import { describe, expect, it } from "vitest";
import { buildSonioxStartMessage, CONTEXT_CHAR_BUDGET } from "./config";

describe("buildSonioxStartMessage", () => {
  it("asks for Romanian with English, Speaker labels, endpoints and reconnect, as 16 kHz PCM", () => {
    const { message } = buildSonioxStartMessage({ glossary: [] });

    expect(message).toMatchObject({
      model: "stt-rt-v6",
      audio_format: "pcm_s16le",
      sample_rate: 16000,
      num_channels: 1,
      language_hints: ["ro", "en"],
      enable_speaker_diarization: true,
      enable_endpoint_detection: true,
      enable_reconnect: true,
    });
    expect(message).not.toHaveProperty("language_hints_strict");
    expect(message).not.toHaveProperty("api_key");
  });

  it("passes the Glossary as context terms, trimmed and without duplicates", () => {
    const { message, omittedTerms } = buildSonioxStartMessage({
      glossary: ["  OSUBB ", "Consiliul Director", "osubb", "", "Erasmus+"],
    });

    expect(message.context?.terms).toEqual([
      "OSUBB",
      "Consiliul Director",
      "Erasmus+",
    ]);
    expect(omittedTerms).toEqual([]);
  });

  it("drops the last Glossary terms that do not fit the context budget, and reports them", () => {
    const many = Array.from({ length: 2000 }, (_, i) => `Termen numărul ${i}`);
    const { message, omittedTerms } = buildSonioxStartMessage({
      glossary: many,
    });

    expect(JSON.stringify(message.context).length).toBeLessThanOrEqual(
      CONTEXT_CHAR_BUDGET,
    );
    expect(message.context?.terms?.[0]).toBe("Termen numărul 0");
    expect(omittedTerms.length).toBeGreaterThan(0);
    expect(message.context!.terms!.length + omittedTerms.length).toBe(2000);
    expect(omittedTerms[0]).toBe(
      `Termen numărul ${message.context!.terms!.length}`,
    );
  });

  it("includes a client reference when given", () => {
    const { message } = buildSonioxStartMessage({
      glossary: [],
      clientReferenceId: "meeting-1",
    });
    expect(message.client_reference_id).toBe("meeting-1");
  });
});
