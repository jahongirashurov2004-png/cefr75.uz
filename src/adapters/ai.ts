import "server-only";
import type { AIProvider } from "./types";

class MockAI implements AIProvider {
  async complete() {
    return { text: "[AI is not configured yet — this is a placeholder response]" };
  }
}

export function getAI(): AIProvider {
  switch (process.env.AI_PROVIDER ?? "mock") {
    // case "anthropic": return new AnthropicAI(process.env.ANTHROPIC_API_KEY!);  ← Stage 8
    default:
      return new MockAI();
  }
}
