export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function mpesaConfigured() {
  return Boolean(
    process.env.MPESA_CONSUMER_KEY &&
      process.env.MPESA_CONSUMER_SECRET &&
      process.env.MPESA_SHORTCODE &&
      process.env.MPESA_PASSKEY &&
      process.env.MPESA_CALLBACK_SECRET,
  );
}

export function cardConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

/** Development-only payment method. Never available in production builds. */
export function testPaymentsAllowed() {
  return process.env.NODE_ENV !== "production" && process.env.ALLOW_TEST_PAYMENTS === "true";
}

export function availablePaymentMethods() {
  return {
    mpesa: mpesaConfigured(),
    card: cardConfigured(),
    cod: true,
    test: testPaymentsAllowed(),
  };
}
