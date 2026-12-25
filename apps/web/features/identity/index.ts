/**
 * Module: identity
 * Owns: auth, profiles, roles
 *
 * Public interface of this module. Other modules import ONLY from
 * "@/features/identity" (enforced by ESLint). See docs/technical-architecture.md §3.1.
 * Server-only: client components receive the actions as props.
 */
export { getCurrentUser, requireUser, requireStaff, requireAdmin, type CurrentUser } from "./session";
export {
  signInAction,
  signInWithGoogle,
  signOut,
  updateProfile,
  changeUserRole,
  type SignInState,
  type FormState,
} from "./actions";
export { safeNext } from "./safe-next";
export { isDisposableEmail } from "./disposable-email";
