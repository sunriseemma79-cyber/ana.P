import type { Metadata } from "next";
import { availablePaymentMethods } from "@/lib/payments/config";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <CheckoutForm methods={availablePaymentMethods()} />;
}
