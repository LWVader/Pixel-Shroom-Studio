# Deploy Holiday Cards on Pixel Shroom Studio

The storefront page is https://www.pixelshroomstudio.com/holiday-cards. It charges $2.95 USD once to create a private card link that lasts seven days. Customers can share the link from their email or messaging app, copy it, or use their device’s share menu.

## Set up the existing Cloudflare Worker

1. Add the files from this update to the Pixel-Shroom-Studio repository. Deploy to the existing `pixel-shroom-studio` Worker. In PowerShell, run `npm.cmd run deploy` from the repository. For a Git-connected build, use the existing deployment flow and run `npm.cmd run db:migrate` before deploying if the build command only runs Wrangler deploy. This applies migration `0008_holiday_cards.sql` to the existing `CAMPAIGN_DB` binding.
2. In the same Stripe account used by the storefront, add a webhook endpoint for `https://www.pixelshroomstudio.com/holiday-cards/stripe-webhook` with the event `checkout.session.completed`. Use the same Stripe mode as the Worker’s `STRIPE_SECRET_KEY`. Copy the new endpoint’s signing secret directly into Cloudflare as `STRIPE_HOLIDAY_WEBHOOK_SECRET`. In PowerShell this can also be entered with `npm.cmd run wrangler -- secret put STRIPE_HOLIDAY_WEBHOOK_SECRET`.

The Worker uses the existing Stripe secret to create and retrieve one-time Checkout Sessions. The amount and currency are set server-side, so the card checkout can use the inline Stripe price without a separate Price ID. The existing monthly webhook has its own endpoint and signing secret.

Confirm the page and the $2.95 checkout in a Stripe test environment before accepting live payments. A signed payment event or a verified Checkout return activates the same card link. Stripe’s [Checkout fulfillment guide](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page) explains this pattern. The existing Worker schedule removes expired card records and photo chunks.
