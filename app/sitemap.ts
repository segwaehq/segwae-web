import { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getPublishedPostsForSitemap } from '@/lib/blog/queries'
import { SITE_URL, profileUrl } from '@/lib/site'

const BASE_URL = SITE_URL

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()
  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, updated_at')
    .eq('status', 'active')
    .or(`application_deadline.is.null,application_deadline.gt.${new Date().toISOString()}`)

  const jobUrls: MetadataRoute.Sitemap = (jobs ?? []).map((job) => ({
    url: `${BASE_URL}/jobs/${job.id}`,
    lastModified: new Date(job.updated_at),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  // Complete public profiles only (half-empty pages hurt SEO). Paged, because
  // PostgREST caps each response at 1,000 rows. Same handle + URL as the
  // profile page's canonical, so Google sees one URL per person.
  const profileUrls: MetadataRoute.Sitemap = []
  const PROFILE_PAGE = 1000
  const MAX_PROFILES = 40_000 // stays under the 50,000-URL sitemap limit
  for (let from = 0; from < MAX_PROFILES; from += PROFILE_PAGE) {
    const { data: users, error } = await supabase
      .from('users')
      .select('username, custom_username, updated_at')
      .eq('is_profile_complete', true)
      .order('id')
      .range(from, from + PROFILE_PAGE - 1)
    if (error) {
      console.error('Sitemap: failed to load profiles:', error.message)
      break
    }
    for (const u of users ?? []) {
      const handle = u.custom_username || u.username
      if (!handle) continue
      profileUrls.push({
        url: profileUrl(handle),
        ...(u.updated_at ? { lastModified: new Date(u.updated_at) } : {}),
        changeFrequency: 'monthly',
        priority: 0.6,
      })
    }
    if (!users || users.length < PROFILE_PAGE) break
  }

  const posts = await getPublishedPostsForSitemap()
  const postUrls: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updated_at),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  return [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE_URL}/jobs`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    ...jobUrls,
    { url: `${BASE_URL}/blog`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    ...postUrls,
    ...profileUrls,
    { url: `${BASE_URL}/store`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/contact`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/privacy-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
  ]
}
