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
          <p className="legal-last-updated">Last Updated: December 22, 2026</p>
          
          <div className="legal-body">
            <h2>1. Introduction</h2>
            <p>Welcome to Healing Milestones, operated by <strong>GenesisApps</strong>. Your privacy is critically important to us. This Privacy Policy explains how we collect, use, and protect your personal information when you use our mobile application, website (<code>healingmilestones.in</code>), Vehicle Safety QR Tags, and related services.</p>
            
            <h2>2. Information We Collect</h2>
            <p>We may collect personal information that you voluntarily provide to us when you register on the App or Website, activate a Vehicle QR Tag, place a sticker or Privacy Shield order, or contact us.</p>
            <ul>
              <li><strong>Account &amp; Profile Info:</strong> Name, email address, phone number, profile picture, and social links.</li>
              <li><strong>Verification Data:</strong> For professionals and organizations applying for a verification badge, we may collect proof of identity, professional certifications, licenses, and organizational affiliation documents.</li>
              <li><strong>User Content:</strong> Stories, milestones, journeys, comments, and interactions you post on the platform.</li>
              <li><strong>Vehicle Safety QR &amp; ICE Details:</strong> Vehicle registration number, optional vehicle label, contact phone number, optional blood group, and optional In Case of Emergency (ICE) family contact number.</li>
              <li><strong>Orders &amp; Shipping Information:</strong> Recipient name, phone number, delivery address, pincode, and payment transaction references for physical QR sticker orders and Privacy Shield plans.</li>
              <li><strong>Usage &amp; Device Data:</strong> Push notification tokens (FCM), device platform, and basic diagnostics to keep alerts reliable.</li>
            </ul>

            <h2>3. Vehicle QR Privacy Shield &amp; Masked Calling</h2>
            <p>When Privacy Shield is enabled on your Vehicle Safety QR Tag, your phone number and your emergency (ICE) contact&apos;s phone number are <strong>never shown publicly</strong> on the scan page. Alerts are delivered via push notifications or private WhatsApp relay, and voice calls are bridged through <strong>Twilio</strong> so neither the scanner nor the vehicle owner/emergency contact sees each other&apos;s phone number. Call metadata (timestamp, duration, and status) is logged solely to deduct call credits and show your tag activity history.</p>

            <h2>4. Payments &amp; Physical Delivery</h2>
            <ul>
              <li><strong>Razorpay:</strong> All online payments (UPI, cards, net banking) are processed securely by Razorpay. Healing Milestones does not store your card numbers, CVV, or UPI PIN.</li>
              <li><strong>Shipping Partners:</strong> For physical QR sticker orders, your delivery name, address, phone number, and pincode are shared with our logistics partners (such as Shiprocket and assigned couriers) strictly to fulfill and track your shipment.</li>
            </ul>

            <h2>5. How We Use Your Information</h2>
            <p>We use the information we collect or receive:</p>
            <ul>
              <li>To facilitate account creation, authentication, and verification badge applications.</li>
              <li>To deliver Vehicle QR alerts, masked voice calls, push notifications, and physical sticker shipments.</li>
              <li>To display public stories, journeys, and profiles according to your chosen privacy settings.</li>
              <li>To provide customer support, prevent abuse, and improve our Services.</li>
            </ul>

            <h2>6. Data Retention &amp; Account Deletion</h2>
            <p>You may delete your account at any time from the Healing Milestones app (<strong>Settings &rarr; Delete Account</strong>). When you delete your account, your profile, stories, milestones, and Vehicle QR contact details (phone numbers, ICE contacts, and vehicle numbers) are permanently removed or scrubbed. Payment order records may be retained as required by Indian tax and accounting laws.</p>

            <h2>7. Data Security</h2>
            <p>We have implemented appropriate technical and organizational security measures designed to protect the security of any personal information we process. However, no electronic transmission or storage can be guaranteed 100% secure.</p>

            <h2>8. Contact Us</h2>
            <p>If you have questions or comments about this Privacy Policy, email us at <a href="mailto:admin@healingmilestones.in" style={{ color: '#D4AF37' }}>admin@healingmilestones.in</a>, review our <Link href="/refund" style={{ color: '#D4AF37' }}>Refund &amp; Shipping Policy</Link>, or visit our <Link href="/help" style={{ color: '#D4AF37' }}>Help &amp; Support Center</Link>.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
