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

/**
 * Starts capturing. `onChunk` receives each chunk with the wall-clock time of
 * its first sample. `onLevel` receives a rough input level (0 to 1) for the
 * level meter and silence warning.
 */
export async function startMicrophone({
  deviceId,
  onChunk,
  onLevel,
}: {
  deviceId?: string;
  onChunk: (chunk: ArrayBuffer, capturedAt: number) => void;
  onLevel?: (level: number) => void;
}): Promise<MicrophoneCapture> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  // The browser resamples the microphone to the context's rate.
  const context = new AudioContext({ sampleRate: 16_000 });
  const moduleUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "application/javascript" }));
  try {
    await context.audioWorklet.addModule(moduleUrl);
  } finally {
    URL.revokeObjectURL(moduleUrl);
  }

  const source = context.createMediaStreamSource(stream);
  const chunker = new AudioWorkletNode(context, "pcm-chunker");
  const chunkMs = (CHUNK_SAMPLES / 16_000) * 1000;

  chunker.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
    const chunk = event.data;
    onChunk(chunk, Date.now() - chunkMs);
    if (onLevel) {
      const samples = new Int16Array(chunk);
      let peak = 0;
      for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
      onLevel(peak / 0x8000);
    }
  };
  source.connect(chunker);

  return {
    async stop() {
      chunker.port.onmessage = null;
      source.disconnect();
      chunker.disconnect();
      for (const track of stream.getTracks()) track.stop();
      await context.close();
    },
  };
}
