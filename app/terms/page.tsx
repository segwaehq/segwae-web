import type { Metadata } from 'next'
import { MATCH_SCORE_DAILY_CAP, PASS_PLANS } from '@/lib/ai/passPlans'
import { SITE_DOMAIN, SITE_URL, SUPPORT_EMAIL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Terms of Service - Segwae',
  description: 'Segwae terms of service and user agreement',
  alternates: { canonical: `${SITE_URL}/terms` },
}

// Update this date whenever the content of these Terms changes.
const LAST_UPDATED = '2 December 2026'

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG')}`

export default function TermsOfService() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="font-satoshi font-black text-5xl mb-8">Terms of Service</h1>
      <p className="font-openSans text-grey2 dark:text-content-muted mb-12">Last updated: {LAST_UPDATED}</p>

      <div className="prose prose-lg max-w-none font-openSans">
        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">1. Acceptance of Terms</h2>
          <p className="text-grey2 dark:text-content-muted leading-relaxed mb-3">
            These Terms of Service apply to the Segwae website ({SITE_DOMAIN}) and the Segwae mobile app (together, &quot;Segwae&quot;).
          </p>
          <p className="text-grey2 dark:text-content-muted leading-relaxed">
            By accessing or using Segwae, you agree to be bound by these Terms of Service. If you do not agree, please do not use our services.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">2. Description of Service</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">Segwae is a careers and professional networking platform that allows users to:</p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Find jobs, apply to them, and track their applications</li>
            <li>Build resumes and use AI tools to tailor a resume and cover letter to a job, check how well they match a job, and prepare for interviews</li>
            <li>Post jobs and manage applicants (for employers)</li>
            <li>Create digital business cards with QR codes</li>
            <li>Connect with other professionals</li>
            <li>Order physical NFC business cards</li>
            <li>Share profile information and social links</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">3. User Accounts</h2>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Registration</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>You must provide accurate and complete information</li>
            <li>You must be at least 13 years old to use Segwae</li>
            <li>One person may only maintain one account</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Account Security</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>You are responsible for maintaining the confidentiality of your account</li>
            <li>You are responsible for all activities under your account</li>
            <li>Notify us immediately of any unauthorized use</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">4. Free Features and AI Passes</h2>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Free</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Access to basic features</li>
            <li>Auto-generated username</li>
            <li>Unlimited connections</li>
            <li>Up to {MATCH_SCORE_DAILY_CAP} AI match scores a day (resets at midnight, Lagos time)</li>
            <li>One free AI credit per account</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">AI Passes</h3>
          <p className="text-grey2 dark:text-content-muted mb-3">
            AI credits are used by our AI tools. One credit tailors one resume to a job (cover letter included) or prepares you for one interview. You can buy credits as:
          </p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>
              <strong>{PASS_PLANS.sprint.label} ({naira(PASS_PLANS.sprint.amountKobo)}):</strong> {PASS_PLANS.sprint.generations_cap} AI credits, valid for {PASS_PLANS.sprint.days} days
            </li>
            <li>
              <strong>{PASS_PLANS.job_hunt.label} ({naira(PASS_PLANS.job_hunt.amountKobo)}):</strong> {PASS_PLANS.job_hunt.generations_cap} AI credits, valid for {PASS_PLANS.job_hunt.days} days
            </li>
            <li>
              <strong>Top-up ({naira(PASS_PLANS.topup.amountKobo)}):</strong> {PASS_PLANS.topup.generations_cap} AI credits that do not expire
            </li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">How AI Passes Work</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Passes and top-ups are one-time purchases. They are not subscriptions and do not renew automatically.</li>
            <li>Prices are in Nigerian Naira (₦), and payment is processed by Paystack.</li>
            <li>Credits from a pass expire when the pass expires. Unused credits do not carry over.</li>
            <li>If an AI tool fails to produce a result, the credit is returned to you automatically.</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Refunds for AI Passes</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>
              If you have not used any credits from a pass or top-up, you can request a refund by emailing{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-mainPurple dark:text-[#b9a4f7] hover:underline">{SUPPORT_EMAIL}</a>.
            </li>
            <li>Once any credit from a purchase has been used, that purchase cannot be refunded.</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">5. Physical Card Orders</h2>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Orders</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>All orders are subject to product availability</li>
            <li>Prices are in Nigerian Naira (₦)</li>
            <li>Payment must be completed before processing</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Shipping</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Currently available in Nigeria only</li>
            <li>Delivery times are estimates, not guarantees</li>
            <li>We are not responsible for delays beyond our control</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Returns and Refunds</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Physical cards cannot be returned once printed</li>
            <li>Refunds available only for unprocessed orders</li>
            <li>Contact support within 24 hours of placing order for cancellation</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">6. User Content</h2>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Your Content</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>You retain ownership of your profile content</li>
            <li>You grant us license to use, display, and distribute your content</li>
            <li>You are responsible for the accuracy of your information</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3">Prohibited Content</h3>
          <p className="text-grey2 dark:text-content-muted mb-3">You may not post content that:</p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Violates laws or regulations</li>
            <li>Infringes intellectual property rights</li>
            <li>Contains false or misleading information</li>
            <li>Is offensive, abusive, or harassing</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">7. Connections and Networking</h2>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Connections are created automatically when someone views your profile</li>
            <li>You cannot disconnect from other users (no block feature currently)</li>
            <li>Connections are permanent once established</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">8. Privacy</h2>
          <p className="text-grey2 dark:text-content-muted">
            Your use of Segwae is also governed by our Privacy Policy, available at{' '}
            <a href="/privacy-policy" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">
              {SITE_DOMAIN}/privacy-policy
            </a>
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">9. Prohibited Uses</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">You may not:</p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Use the service for illegal purposes</li>
            <li>Impersonate others</li>
            <li>Spam or harass other users</li>
            <li>Attempt to hack or compromise our systems</li>
            <li>Scrape or collect user data without permission</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">10. Intellectual Property</h2>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Segwae and its original content are protected by copyright and trademark laws</li>
            <li>Our logo, trademarks, and branding may not be used without permission</li>
            <li>User-generated content belongs to the respective users</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">11. Termination</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">We may terminate or suspend your account at any time for:</p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Violation of these Terms</li>
            <li>Fraudulent activity</li>
            <li>Extended periods of inactivity</li>
          </ul>
          <p className="text-grey2 dark:text-content-muted mt-4">
            You can delete your account at any time. See{' '}
            <a href="/delete-account" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">
              {SITE_DOMAIN}/delete-account
            </a>{' '}
            for how to do it and what happens to your data.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">12. Disclaimer of Warranties</h2>
          <p className="text-grey2 dark:text-content-muted">
            Segwae is provided &quot;as is&quot; without warranties of any kind, either express or implied.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">13. Limitation of Liability</h2>
          <p className="text-grey2 dark:text-content-muted">
            To the maximum extent permitted by law, Segwae shall not be liable for any indirect, incidental, or consequential damages.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">14. Changes to Terms</h2>
          <p className="text-grey2 dark:text-content-muted">
            We reserve the right to modify these Terms at any time. Continued use of the service constitutes acceptance of modified Terms.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">15. Governing Law</h2>
          <p className="text-grey2 dark:text-content-muted">
            These Terms are governed by the laws of Nigeria.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">16. Contact Information</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">For questions about these Terms, contact us at:</p>
          <ul className="list-none text-grey2 dark:text-content-muted space-y-2">
            <li>Email: {SUPPORT_EMAIL}</li>
            <li>Website: <a href="/contact" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">{SITE_DOMAIN}/contact</a></li>
          </ul>
        </section>
      </div>
    </div>
  )
}