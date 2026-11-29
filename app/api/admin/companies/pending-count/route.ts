import { NextResponse } from 'next/server'
import { checkAdminAuth, createAdminClient } from '@/lib/adminAuth'

// GET /api/admin/companies/pending-count — lightweight count for the sidebar badge
export async function GET() {
  await checkAdminAuth()
  const supabase = createAdminClient()

  const { count, error } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('verification_status', 'pending')

  if (error) return NextResponse.json({ error: 'Failed to fetch count' }, { status: 500 })
  return NextResponse.json({ count: count ?? 0 })
}
