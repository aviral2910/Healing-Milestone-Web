import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from '@/components/AuthAwareLogo';

export const metadata: Metadata = {
  title: "Privacy Policy | Healing Milestones",
  description: "Privacy Policy for Healing Milestones",
};

export default function PrivacyPolicy() {
  return (
    <div className="legal-page">
      <header className="banner" style={{ position: 'relative', top: 0 }}>
        <AuthAwareLogo showConnect={false} />
      </header>

      <main className="legal-main">
        <div className="glass-card legal-content">
          <h1 className="legal-title">Privacy Policy</h1>
          <p className="legal-last-updated">Last Updated: December 23, 2026</p>

          <div className="legal-body">
            <h2>1. Introduction</h2>
            <p>Welcome to Healing Milestones, operated by <strong>GenesisApps</strong>. Your privacy is critically important to us. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our mobile application, website (<code>healingmilestones.in</code>), Vehicle Safety QR Tags, and related services.</p>

            <h2>2. Information We Collect</h2>
            <p>We collect personal information that you voluntarily provide when you register on the App or Website, log personal wellness records, activate a Vehicle QR Tag, place a sticker or Privacy Shield order, or contact us:</p>
            <ul>
              <li><strong>Account &amp; Profile Info:</strong> Name, username, email address, phone number, profile picture, bio, and social links.</li>
              <li><strong>Verification Data:</strong> For professionals and organizations applying for a verification badge, proof of identity, professional credentials, licenses, or organizational affiliation documents.</li>
              <li><strong>Community &amp; Journal Content:</strong> Stories, milestones, journeys, time capsules, comments, chats, and moderation reports you submit.</li>
              <li><strong>Personal Wellness &amp; Records Data (Optional):</strong> Documents, lab reports, clinical notes, and biomarker values you choose to store in your private Medical Vault; personal cycle &amp; symptom logs in the Period Cycle Tracker; and Health Snapshots or HM Connect views you explicitly choose to share.</li>
              <li><strong>Vehicle Safety QR &amp; ICE Details:</strong> Vehicle registration number, optional vehicle label, contact phone number, optional blood group, and optional In Case of Emergency (ICE) family contact number.</li>
              <li><strong>Orders &amp; Shipping Information:</strong> Recipient name, phone number, delivery address, pincode, and payment transaction references for physical QR sticker orders and Privacy Shield plans.</li>
              <li><strong>Usage &amp; Device Diagnostics:</strong> Push notification tokens (FCM), crash diagnostics (Firebase Crashlytics), device platform, and app version to keep alerts and app performance reliable.</li>
            </ul>

            <h2>3. Third-Party Processors, AI Features &amp; Cloud Storage</h2>
            <ul>
              <li><strong>AI Assistance (OpenAI):</strong> When you explicitly use optional AI features—such as the AI Story Assistant or Medical Vault lab biomarker extraction—the text or report you submit is sent securely to OpenAI&apos;s API solely to generate your draft or extract biomarker values. We do not sell your data or permit your content to be used to train third-party AI models via API.</li>
              <li><strong>Media &amp; Document Storage (Cloudflare R2 &amp; Firebase):</strong> Photos, audio clips, and Medical Vault files are stored using Cloudflare R2 and Firebase Storage, while authentication, push notifications, and peer chat messages use Google Firebase.</li>
              <li><strong>Vehicle QR Privacy Shield &amp; Masked Calling (Twilio):</strong> When Privacy Shield is enabled on your Vehicle Safety QR Tag, your phone number and emergency (ICE) contact number are <strong>never shown publicly</strong> on the scan page. Alerts are delivered via push notifications or private WhatsApp relay, and voice calls are bridged through <strong>Twilio</strong> so neither party sees the other&apos;s phone number. Call metadata (timestamp, duration, and status) is logged to track call usage and display your tag activity history.</li>
            </ul>

            <h2>4. Payments &amp; Physical Delivery</h2>
            <ul>
              <li><strong>Razorpay:</strong> All online web payments (UPI, cards, net banking) are processed securely by Razorpay. Healing Milestones does not store your card numbers, CVV, or UPI PIN.</li>
              <li><strong>Shipping Partners:</strong> For physical QR sticker orders, your delivery name, address, phone number, and pincode are shared with our logistics partners (such as Shiprocket and assigned couriers) strictly to fulfill and track your shipment.</li>
            </ul>

            <h2>5. How We Use Your Information</h2>
            <ul>
              <li>To provide account authentication, community features, personal wellness tracking, and verification badge applications.</li>
              <li>To deliver Vehicle QR alerts, masked voice calls, push notifications, and physical sticker shipments.</li>
              <li>To power optional AI story drafting and lab biomarker organization when requested by you.</li>
              <li>To enforce community safety (reporting and blocking abusive content), provide support, and fix crashes.</li>
            </ul>

            <h2>6. Data Retention &amp; Account Deletion</h2>
            <p>You may delete your account at any time directly inside the Healing Milestones app (<strong>Settings &rarr; Delete Account</strong>) or follow our <Link href="/delete-account" style={{ color: '#D4AF37' }}>Account &amp; Data Deletion guide</Link>. When you delete your account, your profile, stories, milestones, Medical Vault records, Period Cycle logs, uploaded R2 files, chats, and Vehicle QR contact details (phone numbers, ICE contacts, and vehicle numbers) are permanently removed or scrubbed. Payment order records may be retained only as required by Indian tax and accounting laws.</p>

            <h2>7. Data Security &amp; Informational Disclaimer</h2>
            <p>We apply encryption in transit (HTTPS/TLS), strict access controls, and regular security reviews to protect your data. Personal wellness tools (such as Medical Vault organization, Period Cycle tracking, and Emergency Awareness guides) are for personal organization and general educational awareness only and do not constitute medical advice, diagnosis, or contraception.</p>

            <h2>8. Contact &amp; Grievance Officer</h2>
            <p>If you have questions, privacy requests, or grievances regarding this Privacy Policy, contact our Grievance Officer at <strong>GenesisApps</strong> via email at <a href="mailto:admin@healingmilestones.in" style={{ color: '#D4AF37' }}>admin@healingmilestones.in</a>, review our <Link href="/refund" style={{ color: '#D4AF37' }}>Refund &amp; Shipping Policy</Link>, or visit our <Link href="/contact" style={{ color: '#D4AF37' }}>Contact</Link> and <Link href="/help" style={{ color: '#D4AF37' }}>Help &amp; Support Center</Link> pages.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
