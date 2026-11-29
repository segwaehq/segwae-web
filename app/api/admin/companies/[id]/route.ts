import { NextResponse } from 'next/server'
import { checkAdminAuth, createAdminClient } from '@/lib/adminAuth'

const VALID_STATUSES = ['pending', 'verified', 'rejected'] as const

// PATCH /api/admin/companies/[id] — approve, reject, or reset a company's verification status
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await checkAdminAuth()
  const supabase = createAdminClient()
  const { id } = await params

  try {
    const body = await request.json()
    const { verification_status } = body

    if (!VALID_STATUSES.includes(verification_status)) {
      return NextResponse.json({ error: 'Invalid verification status' }, { status: 400 })
    }

    const patch = {
      verification_status,
      is_verified: verification_status === 'verified',
      verified_at: verification_status === 'verified' ? new Date().toISOString() : null,
      verified_by: verification_status === 'verified' ? admin.id : null,
    }

    const { data, error } = await supabase
      .from('companies')
      .update(patch)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    return NextResponse.json({ company: data })
  } catch (err) {
    console.error('Error updating company verification:', err)
    return NextResponse.json({ error: 'Failed to update company' }, { status: 500 })
  }
}
