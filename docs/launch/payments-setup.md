# Paid events: payment setup (Razorpay)

Razorpay has no setup or monthly fee. It keeps a small percentage of each payment. Test mode is free and moves no real money.

## How it works
1. An organizer sets an event to Paid and enters the fee. Students then see the fee before registering.
2. After registering, the student sees a "Pay" button. The `create-payment` function builds the order on the server, using the fee saved on the event (never an amount sent from the browser).
3. Razorpay tells the `payment-webhook` function when the money is captured. The function checks Razorpay's signature, then records the payment. The browser never decides a payment worked.
4. An organizer can only approve a paid registration after it is marked paid. Organizers can also mark a payment received outside the app, or refunded, from the Registrations tab.

## What you need to do (keys go only in the Supabase dashboard, never in chat or the repo)
1. Create a Razorpay account and finish KYC. Use **Test mode** first.
2. In Razorpay, create API keys. In Supabase, open Edge Functions, then Secrets, and add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Deploy the two functions in `supabase/functions` (`create-payment` with JWT verification on, `payment-webhook` with JWT verification **off**).
4. In Razorpay, add a webhook pointing at the `payment-webhook` address. Choose the events `payment.captured` and `order.paid`, and type a secret. Add the same value to Supabase as `RAZORPAY_WEBHOOK_SECRET`.
5. Test with Razorpay's test cards or UPI, then switch to live keys.

## Open decisions
- Who receives the money. Today all payments go to one Razorpay account (yours). Paying each college directly needs Razorpay Route and each college's KYC.
- Whether Orin keeps a fee. None is added today.
- A lawyer or accountant should review the money flow, refunds and tax (GST) before live payments.
