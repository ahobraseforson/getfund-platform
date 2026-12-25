/**
 * Module: startups
 * Owns: onboarding, startup profile, website analysis
 *
 * Public interface of this module. Other modules import ONLY from
 * "@/features/startups" (enforced by ESLint). See docs/technical-architecture.md §3.1.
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
  profileFacts,
  type Profile,
  type ProfileInput,
  type ProfileDraft,
  type StepKey,
  type Need,
  type Trait,
} from "./profile";
export { getMyStartup, type Startup } from "./server";
export { saveStartupProfile, type SaveResult } from "./actions";
