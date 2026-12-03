import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'

// The contact page is a client component, so its metadata lives here.
export const metadata: Metadata = {
  title: 'Contact — Segwae',
  description: 'Get in touch with the Segwae team.',
  alternates: { canonical: `${SITE_URL}/contact` },
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
