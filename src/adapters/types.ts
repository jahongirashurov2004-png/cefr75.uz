/**
 * Adapter interfaces (Stage 1 spec, B14.2). The app only talks to these.
 * Each external provider (Claude, ElevenLabs, Click, Payme, an SMS gateway...)
 * becomes one small implementation. Until a provider is chosen, a mock is used.
 */
export type OutgoingMessage = {
  channel: "email" | "sms";
  to: string;
  subject?: string;
  text: string;
  /** For the admin outbox: what kind of message this is. */
  kind: string;
};

export interface Messaging {
  send(message: OutgoingMessage): Promise<void>;
}

export interface AIProvider {
  complete(input: { system: string; prompt: string; maxTokens?: number }): Promise<{ text: string }>;
}

export interface SpeechToText {
  transcribe(audio: Blob, opts?: { language?: string }): Promise<{ text: string; durationSeconds?: number }>;
}

export interface TextToSpeech {
  synthesize(text: string, opts: { voice: string }): Promise<Blob>;
}

export type PaymentIntent = { paymentId: string; amountUzs: number; description: string; returnUrl: string };

export interface PaymentProvider {
  readonly name: "click" | "payme" | "uzum" | "mock";
  /** Returns the URL where the user completes the payment. */
  createCheckout(intent: PaymentIntent): Promise<{ checkoutUrl: string }>;
}
