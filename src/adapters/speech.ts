import "server-only";
import type { SpeechToText, TextToSpeech } from "./types";

class MockSTT implements SpeechToText {
  async transcribe() {
    return { text: "" };
  }
}
class MockTTS implements TextToSpeech {
  async synthesize(): Promise<Blob> {
    return new Blob([], { type: "audio/mpeg" });
  }
}

export function getSpeechToText(): SpeechToText {
  switch (process.env.SPEECH_PROVIDER ?? "mock") {
    default:
      return new MockSTT(); // ← provider chosen in Stage 8
  }
}

export function getTextToSpeech(): TextToSpeech {
  switch (process.env.TTS_PROVIDER ?? "mock") {
    default:
      return new MockTTS(); // ← provider chosen in Stage 4
  }
}
