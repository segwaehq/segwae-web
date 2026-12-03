import { notFound } from 'next/navigation'
import { getPublicProfile, profileHandle } from '@/lib/supabase'
import { trackProfileView } from '@/lib/analytics'
import type { Metadata } from 'next'
import ProfileClient from './ProfileClient'
import { SITE_URL, profileUrl } from '@/lib/site'

interface ProfilePageProps {
  // params: { username: string }
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params
  const profile = await getPublicProfile(username)

  if (!profile) {
    return {
      title: 'Profile Not Found - Segwae',
    }
  }

  const title = `${profile.name} - Segwae`
  const description = profile.bio || `${profile.title} | Professional networking profile on Segwae`
  const images = profile.profile_image_url
    ? [{ url: profile.profile_image_url }]
    : [{ url: `${SITE_URL}/logo.png` }]
  // One canonical URL per person, whether they were reached by username or custom username.
  const url = profileUrl(profileHandle(profile))

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: profile.bio || `${profile.title} | Professional networking profile`,
      url,
      images,
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: images.map((i) => i.url),
    },
  }
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params
  const profile = await getPublicProfile(username)

  if (!profile) {
    notFound()
  }

  // Track profile view (server-side)
  await trackProfileView(profile.id)

  // Only fields the owner made visible reach the browser; the id stays on the server.
  const { id: _id, ...publicProfile } = profile
  return <ProfileClient profile={publicProfile} />
}
