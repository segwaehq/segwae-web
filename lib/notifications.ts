import { sendViaZeptomail } from '@/lib/hiring/mailer'
import type { Company } from '@/lib/types'

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function notifyAdminNewCompanyPending(company: Company, ownerEmail: string): Promise<void> {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL
  if (!to) {
    console.warn('[notifications] ADMIN_NOTIFICATION_EMAIL not set — skipping company verification notification')
    return
  }

  const html = `
    <p>A new company profile is waiting for verification review.</p>
    <p><strong>${escapeHtml(company.name)}</strong> (owner: ${escapeHtml(ownerEmail)})</p>
    ${company.website ? `<p>Website: ${escapeHtml(company.website)}</p>` : ''}
    ${company.registration_number ? `<p>Registration number: ${escapeHtml(company.registration_number)}</p>` : ''}
    <p>Review it under Companies in your admin dashboard.</p>
  `

  await sendViaZeptomail(to, `New company pending verification: ${escapeHtml(company.name)}`, html)
}
