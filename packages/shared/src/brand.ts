/**
 * Brand configuration. The product name lives here (and in design tokens),
 * so a rename after domain/trademark checks touches one place.
 */
export const brand = {
  name: "The Venture Network",
  shortName: "Venture Network",
  tagline: "Verified funding for African founders.",
  description:
    "Discover verified grants, accelerators, competitions and investors you are eligible for, track deadlines and draft stronger applications.",
  supportEmail: "support@example.com", // TODO(B-10): replace once the domain is registered
  launchMarket: { country: "GH", currency: "GHS", timezone: "Africa/Accra" },
} as const;

export type Brand = typeof brand;
