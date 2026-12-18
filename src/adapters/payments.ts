import "server-only";
import type { PaymentIntent, PaymentProvider } from "./types";

class MockPayments implements PaymentProvider {
  readonly name = "mock" as const;
  async createCheckout(intent: PaymentIntent) {
    return { checkoutUrl: `${intent.returnUrl}?mock_payment=${intent.paymentId}` };
  }
}

export function getPayments(): PaymentProvider {
  switch (process.env.PAYMENT_PROVIDER ?? "mock") {
    // case "click": return new ClickPayments();  ← Stage 9
    // case "payme": return new PaymePayments();
    default:
      return new MockPayments();
  }
}
