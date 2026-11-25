// Single source of truth for Segwae's public domain.
// To move domains again, change SITE_DOMAIN here, then the two literals that
// can't import TS: `images.remotePatterns` in next.config.ts and public/robots.txt.

export const SITE_DOMAIN = 'getsegwae.com'
export const SITE_URL = `https://${SITE_DOMAIN}`

export const CONTACT_EMAIL = `hello@${SITE_DOMAIN}`
export const SUPPORT_EMAIL = `support@${SITE_DOMAIN}`
export const PRIVACY_EMAIL = `privacy@${SITE_DOMAIN}`
export const NOREPLY_EMAIL = `noreply@${SITE_DOMAIN}`

/** Public profile path shown to users, e.g. "getsegwae.com/profile/". */
export const PROFILE_DISPLAY_PREFIX = `${SITE_DOMAIN}/profile/`

/** Canonical public profile URL. /profile/ resolves both username and custom_username. */
export function profileUrl(handle: string) {
  return `${SITE_URL}/profile/${handle}`
}
