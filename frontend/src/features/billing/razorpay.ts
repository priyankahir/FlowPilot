import type { Payment, PaymentConfirmation } from "./billing.service";

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/** Razorpay insists on a number, also in test mode. This one is from its examples. */
const TEST_CONTACT = "+919000090000";

type RazorpayAnswer = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  order_id: string;
  name: string;
  description: string;
  prefill: { contact: string };
  theme: { color: string };
  handler: (answer: RazorpayAnswer) => void;
  modal: { ondismiss: () => void; confirm_close: boolean };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

/** The payment ended without a result, for a reason that the user can act on. */
export class CheckoutError extends Error {
  override name = "CheckoutError";
}

/** Loaded only when somebody pays, so that no other page waits for it or is seen by Razorpay. */
async function loadRazorpay() {
  if (!window.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        reject(
          new CheckoutError(
            "The payment window could not be loaded. Check your connection or your ad blocker and try again.",
          ),
        );
      };
      document.head.append(script);
    });
  }
  if (!window.Razorpay) throw new Error("Razorpay did not start");
  return window.Razorpay;
}

/** Opens the window of Razorpay. Card details are entered there and never reach us. */
export async function payWithRazorpay(
  keyId: string,
  { orderId }: Payment,
  description: string,
): Promise<PaymentConfirmation> {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    new Razorpay({
      key: keyId,
      order_id: orderId,
      name: "FlowPilot",
      description,
      prefill: { contact: TEST_CONTACT },
      theme: {
        color: getComputedStyle(document.documentElement)
          .getPropertyValue("--color-primary")
          .trim(),
      },
      handler: (answer) =>
        resolve({
          orderId: answer.razorpay_order_id,
          paymentId: answer.razorpay_payment_id,
          signature: answer.razorpay_signature,
        }),
      modal: {
        confirm_close: true,
        ondismiss: () =>
          reject(
            new CheckoutError(
              "You closed the payment window, so the plan has not started. You can try again.",
            ),
          ),
      },
    }).open();
  });
}
