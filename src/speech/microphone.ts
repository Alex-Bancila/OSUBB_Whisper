// Microphone capture as 16 kHz, 16-bit mono PCM in 100 ms chunks, the format
// the Soniox stream is configured for. Browser only. Audio stays in memory and
// goes nowhere but the speech engine (ADR 0001).

const CHUNK_SAMPLES = 1_600; // 100 ms at 16 kHz

// Runs on the audio thread: converts float samples to 16-bit integers and posts
// fixed-size chunks to the page.
const WORKLET_SOURCE = `
class PcmChunker extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Int16Array(${CHUNK_SAMPLES});
    this.filled = 0;
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      const s = Math.max(-1, Math.min(1, channel[i]));
      this.buffer[this.filled++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this.filled === this.buffer.length) {
        this.port.postMessage(this.buffer.buffer, [this.buffer.buffer]);
        this.buffer = new Int16Array(${CHUNK_SAMPLES});
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm-chunker", PcmChunker);
`;

export type MicrophoneCapture = {
  stop(): Promise<void>;
};

type ChunkHandlers = {
  /** Each chunk with the wall-clock time of its first sample. */
  onChunk: (chunk: ArrayBuffer, capturedAt: number) => void;
  /** A rough input level (0 to 1) for the level meter and silence warning. */
  onLevel?: (level: number) => void;
};

/** Starts capturing from the laptop's microphone. */
export async function startMicrophone({
  deviceId,
  ...handlers
}: ChunkHandlers & { deviceId?: string }): Promise<MicrophoneCapture> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  try {
    const pipeline = await startPipeline(
      (context) => context.createMediaStreamSource(stream),
      handlers,
    );
    return {
      async stop() {
        await pipeline.stop();
        for (const track of stream.getTracks()) track.stop();
      },
    };
  } catch (error) {
    for (const track of stream.getTracks()) track.stop();
    throw error;
  }
}

/**
 * Plays an audio file into the same pipeline instead of the microphone, in real
 * time and without sound, for rehearsals and for the pilot clip. The file stays
 * in this browser's memory (ADR 0001).
 */
export async function startAudioFile({
  file,
  onEnded,
  ...handlers
}: ChunkHandlers & {
  file: Blob;
  onEnded?: () => void;
}): Promise<MicrophoneCapture> {
  const url = URL.createObjectURL(file);
  const audio = new Audio(url);
  audio.addEventListener("ended", () => onEnded?.());
  try {
    const pipeline = await startPipeline(
      (context) => context.createMediaElementSource(audio),
      handlers,
    );
    await audio.play();
    return {
      async stop() {
        audio.pause();
        await pipeline.stop();
        URL.revokeObjectURL(url);
      },
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function startPipeline(
  createSource: (context: AudioContext) => AudioNode,
  { onChunk, onLevel }: ChunkHandlers,
): Promise<{ stop(): Promise<void> }> {
  // The browser resamples the input to the context's rate.
  const context = new AudioContext({ sampleRate: 16_000 });
  try {
    const moduleUrl = URL.createObjectURL(
      new Blob([WORKLET_SOURCE], { type: "application/javascript" }),
    );
    try {
      await context.audioWorklet.addModule(moduleUrl);
    } finally {
      URL.revokeObjectURL(moduleUrl);
    }

    const source = createSource(context);
    const chunker = new AudioWorkletNode(context, "pcm-chunker");
    // Connected to the speakers through a muted gain so the browser keeps
    // pulling audio through the chunker; nothing is heard.
    const mute = context.createGain();
    mute.gain.value = 0;
    const chunkMs = (CHUNK_SAMPLES / 16_000) * 1000;

    chunker.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
      const chunk = event.data;
      onChunk(chunk, Date.now() - chunkMs);
      if (onLevel) {
        const samples = new Int16Array(chunk);
        let peak = 0;
        for (let i = 0; i < samples.length; i++)
          peak = Math.max(peak, Math.abs(samples[i]));
        onLevel(peak / 0x8000);
      }
    };
    source.connect(chunker);
    chunker.connect(mute);
    mute.connect(context.destination);
    if (context.state === "suspended") await context.resume();

    return {
      async stop() {
        chunker.port.onmessage = null;
        source.disconnect();
        chunker.disconnect();
        mute.disconnect();
        await context.close();
      },
    };
  } catch (error) {
    await context.close();
    throw error;
  }
}
