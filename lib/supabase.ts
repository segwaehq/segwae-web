import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types

/**
 * LEGACY fallback only (see getPublicProfile): the columns read directly when
 * the get_public_profile() database function isn't installed yet. Never select
 * `*` here: everything returned can end up serialized into the page HTML.
 */
const PROFILE_COLUMNS = [
  'id',
  'name',
  'title',
  'email',
  'phone',
  'bio',
  'portfolio_or_website_link',
  'profile_image_url',
  'cover_image_url',
  'resume_file_url',
  'profile_video_url',
  'profile_video_thumb_url',
  'username',
  'custom_username',
  'is_profile_complete',
  'social_links(id, platform, url, is_enabled)',
  'user_web_preferences(show_email, show_phone, show_portfolio, show_resume, show_profile_video)',
].join(', ')

type ProfileVisibility = Pick<
  WebPreferences,
  'show_email' | 'show_phone' | 'show_portfolio' | 'show_resume' | 'show_profile_video'
>

/** Server-side profile row, including fields the owner may have hidden. */
export interface ProfileRow {
  id: string
  name: string
  title: string | null
  email: string | null
  phone: string | null
  bio: string | null
  portfolio_or_website_link: string | null
  profile_image_url: string | null
  cover_image_url: string | null
  resume_file_url: string | null
  profile_video_url: string | null
  profile_video_thumb_url: string | null
  username: string
  custom_username: string | null
  is_profile_complete: boolean
  social_links: Pick<SocialLink, 'id' | 'platform' | 'url' | 'is_enabled'>[] | null
  user_web_preferences: ProfileVisibility | null
}

/**
 * What the browser receives for a public profile. Hidden fields are already
 * null and only enabled social links are included, so nothing the owner hid is
 * in the page source.
 */
export interface PublicProfile {
  name: string
  title: string | null
  email: string | null
  phone: string | null
  bio: string | null
  portfolio_or_website_link: string | null
  profile_image_url: string | null
  cover_image_url: string | null
  resume_file_url: string | null
  profile_video_url: string | null
  profile_video_thumb_url: string | null
  username: string
  custom_username: string | null
  is_profile_complete: boolean
  social_links: Pick<SocialLink, 'id' | 'platform' | 'url'>[]
}

/** A public profile plus the owner's id (server-side: analytics, metadata). */
export type PublicProfileWithId = PublicProfile & { id: string }

/** Applies the owner's visibility settings. Defaults to visible, as before. */
export function toPublicProfile(row: ProfileRow): PublicProfile {
  const prefs = row.user_web_preferences
  const show = (flag: boolean | null | undefined) => flag ?? true

  return {
    name: row.name,
    title: row.title,
    email: show(prefs?.show_email) ? row.email : null,
    phone: show(prefs?.show_phone) ? row.phone : null,
    bio: row.bio,
    portfolio_or_website_link: show(prefs?.show_portfolio) ? row.portfolio_or_website_link : null,
    profile_image_url: row.profile_image_url,
    cover_image_url: row.cover_image_url,
    resume_file_url: show(prefs?.show_resume) ? row.resume_file_url : null,
    profile_video_url: show(prefs?.show_profile_video) ? row.profile_video_url : null,
    profile_video_thumb_url: show(prefs?.show_profile_video) ? row.profile_video_thumb_url : null,
    username: row.username,
    custom_username: row.custom_username,
    is_profile_complete: row.is_profile_complete,
    social_links: (row.social_links ?? [])
      .filter((link) => link.is_enabled)
      .map(({ id, platform, url }) => ({ id, platform, url })),
  }
}

/** The handle shown and shared for a profile: custom username first. */
export function profileHandle(p: { username: string; custom_username: string | null }) {
  return p.custom_username || p.username
}

/** Quotes a value for a PostgREST filter so commas/parentheses stay literal. */
function postgrestQuote(value: string) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

export interface SocialLink {
  id: string
  user_id: string
  platform: string
  url: string
  is_enabled: boolean
}

export interface PrivacySettings {
  show_phone: boolean
  show_email: boolean
  show_resume: boolean
  show_social_links: boolean
  show_portfolio: boolean
  show_profile_video: boolean
}

export interface WebPreferences {
  user_id: string
  background_color: string
  text_color: string
  show_phone: boolean
  show_email: boolean
  show_portfolio: boolean
  show_resume: boolean
  show_profile_video: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  name: string
  description: string | null
  front_image_url: string
  back_image_url: string
  price: number
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

/**
 * Public profile by username or custom username, with the owner's hidden fields
 * already removed by the database (get_public_profile, migration
 * 2026-12-03_security_phase1_part1.sql). Returns null when there's no such
 * public profile.
 */
export async function getPublicProfile(handle: string): Promise<PublicProfileWithId | null> {
  const { data, error } = await supabase.rpc('get_public_profile', { handle })

  if (error) {
    // PGRST202 = function not found: Part 1 of the migration hasn't been run
    // yet. Fall back to the direct read (works until Part 2 locks it down).
    if (error.code === 'PGRST202') {
      const row = await getProfileRowDirect(handle)
      return row ? { id: row.id, ...toPublicProfile(row) } : null
    }
    console.error('Error fetching public profile:', error)
    return null
  }

  return (data as PublicProfileWithId | null) ?? null
}

// LEGACY direct read — only used as the fallback above. Remove in Phase 2.
async function getProfileRowDirect(username: string): Promise<ProfileRow | null> {
  try {
    const handle = postgrestQuote(username)
    const { data, error } = await supabase
      .from('users')
      .select(PROFILE_COLUMNS)
      .or(`username.eq.${handle},custom_username.eq.${handle}`)
      .single<
        Omit<ProfileRow, 'user_web_preferences'> & {
          user_web_preferences: ProfileVisibility | ProfileVisibility[] | null
        }
      >()

    if (error) throw error

    // The embed can come back as an array (one item or empty) or as an object.
    const prefs = data.user_web_preferences
    return {
      ...data,
      user_web_preferences: Array.isArray(prefs) ? (prefs[0] ?? null) : prefs,
    }
  } catch (error) {
    console.error('Error fetching user profile:', error)
    return null
  }
}

// Submit waitlist entry
export async function submitToWaitlist(name: string, email: string, state: string) {
  try {
    const { data, error } = await supabase
      .from('waitlist')
      .insert([{ name, email, state }])
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Fetch active products
export async function getProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching products:', error)
    return []
  }
}