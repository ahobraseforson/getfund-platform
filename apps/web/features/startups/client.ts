/**
 * Browser-safe part of the startups module, for client components.
 * Server code imports from "@/features/startups".
 */
export {
  STAGE_OPTIONS,
  NEED_OPTIONS,
  TRAIT_OPTIONS,
  REVENUE_OPTIONS,
  MAX_SECTORS,
  founderSectors,
  STEPS,
  ProfileSchema,
  normalizeWebsite,
  firstMissingStep,
  progress,
  draftToInput,
  type Profile,
  type ProfileInput,
  type ProfileDraft,
  type StepKey,
  type Need,
  type Trait,
} from "./profile";
export { saveStartupProfile, type SaveResult } from "./actions";
