import type { PolicyKey, SiteSettings } from "./settings";

/**
 * Default store policies. Editable in Admin › Website content.
 *
 * Formatting: a blank line starts a new paragraph, "## " starts a heading and
 * "- " starts a bullet point. These placeholders are filled in from the site
 * settings when the page is shown: {{email}} {{phone}} {{whatsapp}} {{address}}
 * {{hours}} {{flatFee}} {{freeThreshold}}.
 */
export const DEFAULT_POLICIES: Record<PolicyKey, string> = {
  shipping: `We deliver to every county in Kenya. Every order is packed by hand, sealed, and checked before it leaves our store.

## Delivery times
- Nairobi and surrounding areas: 1–2 business days.
- Other counties: 2–4 business days.
- Orders confirmed before 2:00 pm, Monday to Friday, are usually dispatched the same day. Orders placed later, on weekends or on public holidays are dispatched on the next business day.

## Delivery fees
- A flat delivery fee of KES {{flatFee}} applies to each order.
- Delivery is free on orders of KES {{freeThreshold}} or more.
- The exact fee is always shown at checkout before you pay.

## How delivery works
- Our rider or courier will call or message you on the phone number you gave at checkout before delivering.
- Please check that the outer seal is intact when you receive your parcel. If the package looks damaged or opened, tell the rider and contact us straight away.
- If we cannot reach you after two attempts, we will contact you to arrange a new delivery time. A repeat delivery fee may apply.

## Cash on delivery
Where cash on delivery is available, please have the exact amount ready, or pay by M-Pesa when the rider arrives. We may ask you to confirm the order by phone before dispatch.

## Questions
Contact us on {{phone}} or {{email}} and quote your order reference.`,

  returns: `We want you to love your fragrance. Because perfume is a personal-care product, we have to follow strict hygiene rules on what we can take back.

## What can be returned
- Unopened products in their original, sealed packaging (with the cellophane intact), within 7 days of delivery.
- Products that arrive damaged, leaking or broken.
- The wrong product or size sent by mistake.
- Products that are faulty. For example, the spray mechanism does not work.

## What cannot be returned
- Opened or used fragrances, or products with the cellophane or seal removed, unless they are faulty or were sent in error.
- Products damaged after delivery, through misuse, or by being kept in heat or direct sunlight.
- Gift cards and items marked as final sale at the time of purchase.

## How to request a return
- Contact us within 7 days of delivery at {{email}} or on WhatsApp at {{whatsapp}}.
- Give your order reference, the item, and the reason for the return.
- For damaged, faulty or incorrect items, please report the problem within 48 hours of delivery and include clear photos of the product and its packaging.
- We will confirm whether the return is accepted and arrange collection, or tell you where to drop it off.

## Exchanges
You may exchange an unopened item for another product. If the new item costs more, you pay the difference. If it costs less, we refund the difference as described in our Refund policy.

## Return delivery costs
- If the item is damaged, faulty or wrong, we pay all return and replacement delivery costs.
- For change-of-mind returns of unopened items, the cost of returning the item is yours, and the original delivery fee is not refunded.

Your rights under the Consumer Protection Act, 2012 are not affected by this policy.`,

  refunds: `This policy explains when and how we refund your money.

## When you will be refunded
- An accepted return. See our Returns & exchanges policy.
- An order we cancel because an item is out of stock, or because of a pricing error.
- An order you cancel before it has been dispatched.
- A payment taken twice, or for the wrong amount, by mistake.

## Damaged, faulty or incorrect items
You can choose a replacement of the same product, an exchange for a different product, or a full refund. This includes the delivery fee you paid.

## How refunds are paid
- M-Pesa payments are refunded to the same M-Pesa number. They usually arrive within 3 business days of approval.
- Card payments are refunded to the same card. Your bank may take 5–10 business days to show the refund on your statement.
- Cash on delivery payments are refunded by M-Pesa to the phone number on the order.

## Timing
We inspect returned items within 2 business days of receiving them. We then confirm by email or SMS whether the refund is approved. Approved refunds are sent within 3 business days. If your refund hasn't arrived within the times above, contact us. Please also check with your bank or Safaricom.

## Partial refunds
We may give a partial refund for an item returned without its original packaging, or with parts missing, when that wasn't our fault. We'll always tell you before we process it.

## Contact
Email {{email}} or call {{phone}} ({{hours}}). Please quote your order reference.`,

  privacy: `Anné ("we", "us") respects your privacy. This policy explains what personal data we collect, why we collect it, and your rights under the Data Protection Act, 2019 of Kenya. Anné is the data controller for the personal data described here.

## What we collect
- Order details: your name, phone number, email address, delivery address, the products you order, and the payment method you choose.
- Payment confirmations: the M-Pesa receipt number or card payment reference we receive from our payment providers. We never see or store your M-Pesa PIN or your full card number.
- Newsletter: your email address, if you subscribe.
- Messages: anything you send when you contact us.
- Technical data: basic information your browser sends, such as IP address and device type. This is used to keep the site secure and working. If you accept analytics or marketing cookies, we also collect information about how you use the site. See our Cookie policy.

## Why we use it
- To process, deliver and support your orders. We do this to perform our contract with you.
- To prevent fraud and keep our systems secure. This is in our legitimate interests.
- To keep records required by law, for example tax records.
- To send you our newsletter and offers, only if you have agreed. You can unsubscribe at any time.
- To measure and improve the site, and to show relevant adverts, only if you accept those cookies.

## Who we share it with
We share only what each provider needs to do its job:
- Payment providers: Safaricom (M-Pesa) and our card processor (Paystack).
- Delivery riders and couriers.
- Our website hosting and email providers.
- If you accept analytics or marketing cookies: Google (Analytics) and Meta (Facebook and Instagram).
- Authorities, when the law requires it.

We never sell your personal data. Some of these providers may store data outside Kenya. Where they do, we rely on the safeguards required by the Data Protection Act.

## How long we keep it
We keep order and payment records for up to 7 years, as required for tax and accounting. We keep newsletter data until you unsubscribe. We delete or anonymise other data when it is no longer needed.

## Your rights
You have the right to:
- be told how your data is used;
- see the personal data we hold about you;
- correct it;
- have it deleted;
- object to its use, including for marketing;
- receive a copy in a usable format.

To use any of these rights, email {{email}}. We will reply within 7 days. If you are not satisfied, you can complain to the Office of the Data Protection Commissioner (ODPC) at www.odpc.go.ke.

## Security
Payments are processed by our payment providers over encrypted connections. Our staff accounts are protected with strong passwords and access controls, and every change in the system is logged.

## Children
Our store is not aimed at children under 18. We do not knowingly collect their personal data.

## Changes
We may update this policy. The latest version is always on this page.

## Contact
Anné, {{address}}. Email: {{email}}. Phone: {{phone}}.`,

  cookies: `Cookies are small files that a website stores in your browser. We use as few as we can.

## Essential (always on)
- Shopping bag: your bag is saved in your browser's local storage, on your own device, so it is still there when you come back.
- Security: the site uses technical safeguards to block abuse. Staff who sign in to the admin area also receive a secure sign-in cookie.

These are needed for the store to work, so they cannot be switched off.

## Analytics (only if you accept)
If you accept, we use Google Analytics to count visits and see which pages are popular. It sets cookies such as _ga. This helps us improve the store. It does not tell us who you are.

## Marketing (only if you accept)
If you accept, we use the Meta Pixel to measure our Facebook and Instagram adverts and to show you relevant ones. It sets cookies such as _fbp.

## Your choice
When you first visit, we ask whether you accept analytics and marketing cookies. These cookies are not loaded until you accept. You can change your mind at any time with the "Cookie settings" link at the bottom of every page. You can also delete cookies in your browser settings.

## Contact
Questions about cookies: {{email}}.`,

  terms: `These terms apply to every purchase from Anné. By placing an order you agree to them. Please read them together with our Delivery, Returns, Refund and Privacy policies.

## About us
Anné is a fragrance retailer based at {{address}}. You can contact us at {{email}} or {{phone}}.

## Our products
- We sell only authentic products, bought through authorised distributors.
- Product photos are for illustration. Packaging can change, and may differ slightly from the photo.
- Fragrance smells different on different skin. Please check the listed ingredients if you have allergies or sensitive skin, and stop using a product if it irritates.

## Prices and payment
- All prices are in Kenyan Shillings (KES) and include VAT where it applies.
- Prices and offers can change at any time. The price shown at checkout when you place your order is the price you pay.
- We accept M-Pesa, card payments, and, where offered, cash on delivery.
- Online payments must be completed within 45 minutes of placing the order. After that, the order is cancelled automatically and the items are released.

## Orders
- An order is accepted when payment is confirmed. For cash on delivery, an order is accepted when our team confirms it.
- We may refuse or cancel an order if an item is out of stock, if there is an obvious pricing error, or if we suspect fraud. If we cancel, any payment is refunded in full.
- Promotional codes have their own conditions and dates. They cannot be exchanged for cash, and only one code can be used per order unless we say otherwise.

## Delivery, returns and refunds
These are covered by our Delivery & shipping, Returns & exchanges, and Refund policies. Ownership of the products, and responsibility for them, passes to you on delivery.

## Our responsibility
We take care to keep the information on this site accurate. We are not responsible for losses we could not reasonably have foreseen. Nothing in these terms limits your rights under the Consumer Protection Act, 2012, or any liability that cannot be limited by law.

## Use of the website
Do not misuse the site, try to access areas you are not allowed into, or copy its content for commercial use without our permission.

## Governing law
These terms are governed by the laws of Kenya. If there is a dispute, we will first try to settle it with you directly. If we can't, it will be handled by the courts of Kenya.

## Changes
We may update these terms. The version on this site when you place your order applies to that order.`,
};

export function fillPolicy(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? m);
}

export function policyVars(s: SiteSettings): Record<string, string> {
  return {
    email: s.contact.email,
    phone: s.contact.phone,
    whatsapp: s.contact.whatsapp || s.contact.phone,
    address: s.contact.address,
    hours: s.contact.hours,
    flatFee: s.shipping.flatFee.toLocaleString("en-KE"),
    freeThreshold: s.shipping.freeThreshold.toLocaleString("en-KE"),
  };
}
