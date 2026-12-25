/**
 * Module: data-ops
 * Owns: sources, AI discovery/extraction, verification, publish, flags (admin)
 *
 * Public interface of this module. Other modules import ONLY from
 * "@/features/data-ops" (enforced by ESLint). See docs/technical-architecture.md §3.1.
 * Server-only except the pure helpers (checks, zoned-time); client components get actions as props.
 */
export {
  getReferenceData,
  listOpportunities,
  countOpportunitiesByFilter,
  getOpportunityForStaff,
  listSources,
  listReports,
  countOpenReports,
  type ReferenceData,
  type OpportunityListFilter,
  type OpportunityListItem,
  type OpportunityDetail,
  type Requirement,
  type VerificationRecord,
  type ChangeRecord,
  type SourceRow,
  type ReportRow,
} from "./queries";
export {
  saveOpportunity,
  verifyCheck,
  unverifyCheck,
  setListingState,
  addRequirement,
  removeRequirement,
  saveSource,
  toggleSource,
  resolveReport,
  type ActionState,
} from "./actions";
export { CHECKS, describeCheck, checkState, type CheckState, type CheckSubject } from "./checks";
export { COMMON_TIME_ZONES, utcToZonedLocal, zonedLocalToUtc } from "./zoned-time";
export { parseOpportunityForm } from "./opportunity-form";
export type { OpportunityFormDefaults } from "./form-defaults";
export {
  getAiStatus,
  listCandidates,
  countNewCandidates,
  getCandidate,
  type AiStatus,
  type CandidateListItem,
  type CandidateDetail,
} from "./ai-queries";
export { readPageWithAi, checkSourceForChanges, setCandidateStatus } from "./ai-actions";
export {
  FIELD_KEYS,
  FIELD_LABELS,
  extractionToFormDefaults,
  type Extraction,
  type FieldKey,
  type Confidence,
} from "./extraction";
