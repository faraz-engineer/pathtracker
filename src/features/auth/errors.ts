export const GENERIC_SIGNIN_ERROR =
  "Invalid email or password. Please check your credentials and try again.";

export const GENERIC_SIGNUP_NOTICE =
  "Request received. If this email is eligible, check your inbox to confirm your account or sign in.";

export const GENERIC_RATE_LIMIT_ERROR =
  "Too many attempts. Please wait a few minutes before trying again.";

export const GENERIC_AUTH_UNAVAILABLE_ERROR =
  "Authentication service is not configured or temporarily unavailable.";

/**
 * Normalizes sign-in errors into a single generic message so attackers cannot
 * enumerate registered accounts, unconfirmed emails, or password states.
 */
export function mapSignInError(): string {
  return GENERIC_SIGNIN_ERROR;
}

/**
 * Normalizes sign-up responses so existing accounts cannot be detected.
 */
export function mapSignUpNotice(): string {
  return GENERIC_SIGNUP_NOTICE;
}
