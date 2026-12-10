/**
 * Company and contact details, in one place.
 *
 * PLACEHOLDERS — replace before launch. Legal pages, the contact page and the
 * footer all read from here, so correcting a value once corrects it everywhere.
 * The registered address, CIN and GSTIN in particular must match the actual
 * incorporation record; a wrong one on a public terms page is worse than none.
 */
export const COMPANY = {
  legalName: "GrindX Technologies Pvt. Ltd.",
  productName: "Creefi",
  /** TODO: replace with the registered office on the incorporation certificate. */
  addressLines: ["Registered office", "Kolkata, West Bengal", "India"],
  state: "West Bengal",
  country: "India",
  /** TODO: replace with the real CIN once available. */
  cin: "CIN — to be added",
  /** TODO: replace with the real GSTIN once registered. */
  gstin: "GSTIN — to be added",
  jurisdiction: "the courts at Kolkata, West Bengal",
} as const;

export const CONTACT = {
  general: "hello@creefi.in",
  support: "support@creefi.in",
  privacy: "privacy@creefi.in",
  grievance: "grievance@creefi.in",
  /** DPDP Act 2023 requires a named Data Protection Officer contact. */
  dpoTitle: "Data Protection Officer",
  responseTarget: "2 working days",
  grievanceTarget: "30 days",
} as const;

/**
 * Last review date for the legal pages. Bump it whenever the text changes —
 * a policy with a stale date reads as abandoned.
 */
export const POLICY_LAST_UPDATED = "12 August 2026";

/** Matches CONSENT_POLICY_VERSION in the API, which stamps every consent record. */
export const POLICY_VERSION = "2026-08-01";
