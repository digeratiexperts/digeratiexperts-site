import type { StripeCheckoutDeps } from "./storeStripeCheckout";
import { stripeCheckoutRepo } from "./storeStripeRepo";
import { isValidOrderConfirmationToken, orderConfirmationToken } from "./orderConfirmationToken";

/** Production wiring for the Stripe store checkout. */
export function stripeCheckoutDeps(): StripeCheckoutDeps {
  return {
    repo: stripeCheckoutRepo,
    confirmationToken: orderConfirmationToken,
    isValidConfirmationToken: isValidOrderConfirmationToken,
    hubCatalog: async () => (await import("./storeHubCatalog")).loadStoreHubCatalogFromHub(),
    priceOverrides: async (clientId) => {
      const { resolveClientPricingRows, toPriceOverrides } = await import("./storeClientPricing");
      return toPriceOverrides(await resolveClientPricingRows(clientId));
    },
  };
}
