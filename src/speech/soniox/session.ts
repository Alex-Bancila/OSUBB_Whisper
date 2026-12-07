import { SonioxClient } from "@soniox/client";
import type {
  EngineSessionHandlers,
  OpenEngineSession,
} from "../meeting-capture";
import type { SonioxStartMessage } from "./config";
import { mapSonioxTokens } from "./messages";

// One Soniox stream through the official SDK, which repairs drops shorter than
// the stream's idle timeout by itself. Longer outages, rotation and Pause are
// handled one level up, in MeetingCapture.
//
// Not yet run against Soniox: it needs the OSUBB account's key.

type Options = {
  /** Fetches a short-lived key from our server (POST /api/soniox-key). */
  getTemporaryKey: () => Promise<string>;
  /** Built fresh for each stream so Glossary changes apply to the next one. */
  getConfig: () => SonioxStartMessage;
};

export function sonioxSessionOpener({
  getTemporaryKey,
  getConfig,
}: Options): OpenEngineSession {
  return async (handlers: EngineSessionHandlers) => {
    const apiKey = await getTemporaryKey();
    const client = new SonioxClient({ config: { api_key: apiKey } });
    const session = client.realtime.stt(getConfig(), { api_key: apiKey });

    // Endpoints come as their own event; drop any <end> token from results so
    // each endpoint is counted once.
    session.on("result", (result) => {
      const tokens = mapSonioxTokens(result.tokens).filter(
        (t) => t.kind === "word",
      );
      if (tokens.length > 0) handlers.onTokens(tokens);
    });
    session.on("endpoint", () => handlers.onTokens([{ kind: "endpoint" }]));
    // An error after the SDK gave up continuing the stream (or any other
    // fatal error) means this stream is over.
    session.on("error", (error) => handlers.onLost(error));

    await session.connect();

    return {
      sendAudio: (chunk) => session.sendAudio(chunk),
      finish: () => session.finish(),
      close: () => session.close(),
    };
  };
}
