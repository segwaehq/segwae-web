import type { Metadata } from 'next'
import { PROFILE_DISPLAY_PREFIX, SITE_DOMAIN, SITE_URL, SUPPORT_EMAIL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Delete Account - Segwae',
  description: 'Request deletion of your Segwae account and associated data',
  alternates: { canonical: `${SITE_URL}/delete-account` },
}

export default function DeleteAccount() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="font-satoshi font-black text-5xl mb-8">Account Deletion</h1>
      <p className="font-openSans text-grey2 dark:text-content-muted mb-12">
        How to delete your Segwae account and data. This applies to the Segwae app on Google Play and the Segwae website ({SITE_DOMAIN}), which share the same account.
      </p>

      <div className="prose prose-lg max-w-none font-openSans">
        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">How to Delete Your Account</h2>
          <p className="text-grey2 dark:text-content-muted leading-relaxed mb-6">
            We respect your right to delete your Segwae account and associated data. You have two options to request account deletion:
          </p>

          <div className="bg-lightPurple dark:bg-[#241d38] border-l-4 border-mainPurple dark:border-[#6a4fb0] p-6 rounded-r-lg mb-6">
            <h3 className="font-spaceGrotesk font-bold text-2xl mb-4 text-mainPurple dark:text-[#b9a4f7]">Option A: In the Segwae App (Recommended)</h3>
            <ol className="list-decimal pl-6 text-grey2 dark:text-content-muted space-y-2">
              <li>Open the <strong>Segwae app</strong> and sign in</li>
              <li>On the <strong>Home</strong> tab, tap the <strong>Settings</strong> (gear) icon at the top right of the screen</li>
              <li>Scroll down to the <strong>Account</strong> section and tap <strong>&quot;Delete Account&quot;</strong></li>
              <li>Read the warning, type <strong>DELETE</strong> in capital letters, then tap <strong>&quot;Delete Account&quot;</strong></li>
              <li>Your account is now scheduled for deletion and will be permanently deleted after a <strong>48-hour grace period</strong> (within 24 hours of it ending)</li>
            </ol>
            <p className="text-grey2 dark:text-content-muted mt-4">
              <strong>Changed your mind?</strong> During the 48 hours, open <strong>Settings</strong> again and tap <strong>&quot;Cancel Deletion&quot;</strong>.
            </p>
          </div>

          <div className="bg-grey5 dark:bg-surface-raised border-l-4 border-grey3 dark:border-line p-6 rounded-r-lg">
            <h3 className="font-spaceGrotesk font-bold text-2xl mb-4 text-grey1 dark:text-content">Option B: Email Request</h3>
            <p className="text-grey2 dark:text-content-muted mb-4">
              If you can&apos;t use the app, send an email to:{' '}
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Account%20Deletion%20Request`} className="text-mainPurple dark:text-[#b9a4f7] hover:underline font-semibold">{SUPPORT_EMAIL}</a>
            </p>
            <p className="text-grey2 dark:text-content-muted mb-3">Include the following information in your email:</p>
            <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
              <li><strong>Subject:</strong> &quot;Account Deletion Request&quot;</li>
              <li><strong>Your registered email address</strong> (the one you used to sign up). Please send the request from this address so we can verify it&apos;s you.</li>
              <li><strong>Your Segwae username</strong> (if applicable)</li>
              <li><strong>Reason for deletion</strong> (optional, but helps us improve)</li>
            </ul>
            <p className="text-grey2 dark:text-content-muted mt-4">
              We will process your request within <strong>7 business days</strong> and send you a confirmation email when completed.
            </p>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">What Data Gets Deleted</h2>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3 text-successGreen">Data That Is Deleted:</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li><strong>Profile information:</strong> Name, title, bio, and all personal details</li>
            <li><strong>Contact information:</strong> Phone number, email address, and saved delivery addresses</li>
            <li><strong>Media files:</strong> Profile photos, cover images, and video introductions</li>
            <li><strong>Resumes and career data:</strong> Uploaded resumes/CVs, your career profile, and resumes, cover letters and interview prep created with our AI tools</li>
            <li><strong>Job applications:</strong> Your applications and their history</li>
            <li><strong>AI credits and passes:</strong> Any remaining credits and active passes are removed and cannot be restored</li>
            <li><strong>Social media links:</strong> All connected social media accounts</li>
            <li><strong>Your digital profile:</strong> Your {PROFILE_DISPLAY_PREFIX}username page will be permanently deactivated</li>
            <li><strong>Business card settings:</strong> Your card designs and settings</li>
            <li><strong>Network data:</strong> Saved connections and contact lists</li>
            <li><strong>Notifications</strong></li>
            <li><strong>Account credentials:</strong> Login information and authentication data</li>
          </ul>

          <h3 className="font-spaceGrotesk font-semibold text-2xl mt-6 mb-3 text-warningYellow">Data That May Be Retained:</h3>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li><strong>Order history:</strong> Physical NFC card orders (retained for 7 years for legal and accounting requirements)</li>
            <li><strong>Payment records:</strong> Transaction history for card orders and AI pass purchases (retained per financial regulations, up to 7 years)</li>
            <li><strong>Legal compliance data:</strong> Limited data required for fraud prevention and legal obligations (anonymized where possible)</li>
          </ul>
          <p className="text-grey2 dark:text-content-muted mt-4">
            <strong>Note:</strong> If you applied to a job, the employer may already have made their own copy of your application (for example, by downloading your CV). Those copies are held by the employer, not by Segwae, so we can&apos;t delete them.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Data Retention Timeline</h2>
          <div className="bg-grey6 dark:bg-surface-raised p-6 rounded-lg">
            <ul className="list-none text-grey2 dark:text-content-muted space-y-3">
              <li className="flex items-start">
                <span className="font-spaceGrotesk font-bold text-mainPurple dark:text-[#b9a4f7] mr-3 mt-1">•</span>
                <span><strong>Profile & personal data:</strong> Deleted within 24 hours after the 48-hour grace period ends (in-app requests), or within 7 business days (email requests)</span>
              </li>
              <li className="flex items-start">
                <span className="font-spaceGrotesk font-bold text-mainPurple dark:text-[#b9a4f7] mr-3 mt-1">•</span>
                <span><strong>Backup systems:</strong> Completely cleared within 30 days</span>
              </li>
              <li className="flex items-start">
                <span className="font-spaceGrotesk font-bold text-mainPurple dark:text-[#b9a4f7] mr-3 mt-1">•</span>
                <span><strong>Order/payment records:</strong> Retained per legal requirements (up to 7 years)</span>
              </li>
            </ul>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Important: Impact on Physical NFC Cards</h2>
          <div className="bg-errorRed/10 border border-errorRed/30 p-6 rounded-lg">
            <p className="text-grey1 dark:text-content font-semibold mb-3">⚠️ Please read carefully before deleting your account:</p>
            <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
              <li>
                <strong>Your profile link will stop working:</strong> When you delete your account, your Segwae profile username ({PROFILE_DISPLAY_PREFIX}yourname) will be permanently removed and deactivated.
              </li>
              <li>
                <strong>Physical NFC cards become inactive:</strong> Any physical NFC business cards you&apos;ve ordered will no longer work for sharing your profile, as the digital profile they link to will be deleted.
              </li>
              <li>
                <strong>QR codes will fail:</strong> QR codes on your physical cards will no longer direct to your profile.
              </li>
              <li>
                <strong>No refunds on cards:</strong> We cannot retrieve physical cards that have been delivered, and no refunds will be issued for cards that stop working due to account deletion.
              </li>
              <li>
                <strong>Permanent action:</strong> Once deleted, your username may become available for others to claim in the future.
              </li>
            </ul>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Confirmation & Finalization</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">After processing your deletion request:</p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>You will receive a <strong>confirmation email</strong> at your registered email address when your account has been successfully deleted</li>
            <li>This email will include details about what data was deleted and what (if any) was retained for legal compliance</li>
            <li><strong className="text-errorRed">Once the grace period has ended, this action cannot be undone</strong> — you will need to create a new account to use Segwae again</li>
            <li>Your username will be permanently released and may become available for others to use</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Alternative: Temporarily Deactivate Account</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">
            If you&apos;re not ready for permanent deletion, consider temporarily deactivating your account instead:
          </p>
          <ul className="list-disc pl-6 text-grey2 dark:text-content-muted space-y-2">
            <li>Your profile will be hidden from public view</li>
            <li>Your data will be preserved</li>
            <li>You can reactivate anytime by logging back in</li>
            <li>Your physical NFC cards will continue to work when you reactivate</li>
          </ul>
          <p className="text-grey2 dark:text-content-muted mt-4">
            To deactivate (instead of delete), contact us at <a href={`mailto:${SUPPORT_EMAIL}`} className="text-mainPurple dark:text-[#b9a4f7] hover:underline">{SUPPORT_EMAIL}</a> with the subject &quot;Deactivate Account&quot;.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Questions or Issues?</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">
            If you have any questions about account deletion or need assistance with the process, please contact us:
          </p>
          <ul className="list-none text-grey2 dark:text-content-muted space-y-2">
            <li><strong>Email:</strong> <a href={`mailto:${SUPPORT_EMAIL}`} className="text-mainPurple dark:text-[#b9a4f7] hover:underline">{SUPPORT_EMAIL}</a></li>
            <li><strong>Website:</strong> <a href="/contact" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">{SITE_DOMAIN}/contact</a></li>
          </ul>
          <p className="text-grey2 dark:text-content-muted mt-4">
            Our support team is available to help you understand the implications of account deletion and answer any questions before you proceed.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="font-spaceGrotesk font-bold text-3xl mb-4">Related Information</h2>
          <p className="text-grey2 dark:text-content-muted mb-3">For more information about how we handle your data:</p>
          <ul className="list-none text-grey2 dark:text-content-muted space-y-2">
            <li>
              • <a href="/privacy-policy" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">Privacy Policy</a> — Learn how we collect and use your data
            </li>
            <li>
              • <a href="/terms" className="text-mainPurple dark:text-[#b9a4f7] hover:underline">Terms of Service</a> — Review our terms and conditions
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
