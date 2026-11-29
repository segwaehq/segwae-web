import { NextResponse } from 'next/server'
import { checkAdminAuth, createAdminClient } from '@/lib/adminAuth'

// GET /api/admin/companies — list all companies for the verification queue
export async function GET() {
  await checkAdminAuth()
  const supabase = createAdminClient()

  try {
    const { data: companies, error } = await supabase
      .from('companies')
      .select('*')
      .order('verification_status', { ascending: true }) // 'pending' sorts before 'rejected'/'verified'
      .order('created_at', { ascending: false })

    if (error) throw error

    const ownerIds = [...new Set((companies ?? []).map((c) => c.owner_id))]
    const { data: owners } = ownerIds.length
      ? await supabase.from('users').select('id, email').in('id', ownerIds)
      : { data: [] }

    const ownerEmailById = new Map((owners ?? []).map((o) => [o.id, o.email as string]))
    const result = (companies ?? []).map((c) => ({
      ...c,
      owner_email: ownerEmailById.get(c.owner_id) ?? null,
    }))

    return NextResponse.json({ companies: result })
  } catch (err) {
    console.error('Error fetching companies:', err)
    return NextResponse.json({ error: 'Failed to fetch companies' }, { status: 500 })
  }
}
