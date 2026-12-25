/**
 * Module: opportunities
 * Owns: catalogue reads, search, filters, detail pages
 *
 * Public interface of this module. Other modules import ONLY from
 * "@/features/opportunities" (enforced by ESLint). See docs/technical-architecture.md §3.1.
 * format.ts is pure and safe in client components (import types/helpers from there via this index).
 */
export {
  OPPORTUNITIES_TAG,
  PAGE_SIZE,
  getCatalogStats,
  listOpportunities,
  listHighlights,
  getOpportunityBySlug,
  listRelated,
  getPublicReference,
  listSitemapEntries,
  type OpportunityCard,
  type OpportunityDetail,
  type CatalogStats,
  type DirectoryQuery,
  type PublicReference,
} from "./queries";
export { reportOpportunity, type ReportState } from "./actions";
export {
  CATEGORIES,
  TYPE_LABELS,
  STAGE_LABELS,
  categoryBySlug,
  categoryOfType,
  formatAmount,
  formatDate,
  formatDeadline,
  windowLabel,
  confirmedFields,
  humanize,
  countrySlug,
  directoryHref,
  type DirectoryFilters,
  jsonLd,
  type Category,
  type CategorySlug,
} from "./format";
