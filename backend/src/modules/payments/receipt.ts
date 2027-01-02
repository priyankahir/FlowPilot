import PDFDocument from "pdfkit";
import type { PaymentProvider } from "../../integrations/payments/payment-gateway.js";
import { PERIOD_DAYS, PLANS } from "../subscriptions/plans.js";
import type { PublicUser } from "../users/user.service.js";
import type { PaymentDocument } from "./payment.model.js";

const MARGIN = 56;
const LABEL_WIDTH = 130;
const COLORS = {
  brand: "#2457d6",
  accent: "#9fe3ee",
  text: "#111827",
  muted: "#5b6472",
  line: "#d9dee7",
};

const METHODS: Record<PaymentProvider, string> = {
  razorpay: "Razorpay (test mode)",
  simulated: "Simulated payment",
};

/** The fonts that are part of every PDF reader have Western European letters only. */
const isPrintable = (text: string) => /^[ -~\u00a0-\u00ff]+$/.test(text);

/** With the code of the currency, because those fonts have no rupee sign. */
const formatAmount = (minorUnits: number, currency: string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(minorUnits / 100);

const formatPaidAt = (date: Date) =>
  `${new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date)} (IST)`;

/** Draws the receipt as one page. The caller reads the document as a stream. */
export function createReceipt(
  payment: PaymentDocument,
  customer: PublicUser,
): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    info: { Title: `Payment receipt ${payment.id}`, Author: "FlowPilot" },
  });
  const right = doc.page.width - MARGIN;
  const width = right - MARGIN;
  const amount = formatAmount(payment.amount, payment.currency);

  const drawLine = () => {
    doc.moveTo(MARGIN, doc.y).lineTo(right, doc.y).stroke(COLORS.line);
    doc.y += 16;
  };
  const drawRow = (label: string, value: string) => {
    const top = doc.y;
    doc.fillColor(COLORS.muted).text(label, MARGIN, top);
    doc
      .fillColor(COLORS.text)
      .text(value, MARGIN + LABEL_WIDTH, top, { width: width - LABEL_WIDTH });
    doc.y += 8;
  };
  const drawPrice = (label: string) => {
    const top = doc.y;
    doc.fillColor(COLORS.text).text(label, MARGIN, top);
    doc.text(amount, MARGIN, top, { width, align: "right" });
    doc.y += 14;
  };

  doc.save().translate(MARGIN, MARGIN);
  doc.roundedRect(0, 0, 32, 32, 8).fill(COLORS.brand);
  doc.path("M6 12c0-3.7 2.7-6 6.5-6H26c-.5 3.7-3.5 6-7.3 6z").fill("#fff");
  doc
    .path(
      "M6 26v-6.5C6 16 8 14 11.5 14H22c-.5 3.7-3.3 6-7 6h-1.5c-1 0-1.5.5-1.5 1.5V26z",
    )
    .fill(COLORS.accent);
  doc.restore();
  doc.font("Helvetica-Bold").fillColor(COLORS.text);
  doc.fontSize(16).text("FlowPilot", MARGIN + 42, MARGIN + 9);

  doc.fontSize(24).text("Payment receipt", MARGIN, MARGIN + 72);
  doc.y += 16;
  doc.font("Helvetica").fontSize(10.5);
  drawLine();
  drawRow("Receipt number", payment.id);
  drawRow("Paid on", formatPaidAt(payment.paidAt ?? payment.createdAt));
  drawRow("Payment method", METHODS[payment.provider]);
  drawRow("Payment ID", payment.gatewayPaymentId ?? "-");
  drawRow("Order ID", payment.gatewayOrderId);
  if (isPrintable(customer.name)) drawRow("Customer", customer.name);
  drawRow("Email", customer.email);
  doc.y += 8;
  drawLine();
  drawPrice(`${PLANS[payment.plan].name} plan for ${PERIOD_DAYS} days`);
  drawLine();
  doc.font("Helvetica-Bold").fontSize(13);
  drawPrice("Total paid");
  doc.y += 20;
  doc.font("Helvetica").fontSize(9.5).fillColor(COLORS.muted);
  doc.text(
    "This payment was made in test mode, so no money has moved. This receipt is not a tax invoice.",
    MARGIN,
    doc.y,
    { width },
  );
  doc.end();
  return doc;
}
