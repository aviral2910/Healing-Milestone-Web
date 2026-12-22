import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from '@/components/AuthAwareLogo';


export const metadata: Metadata = {
  title: "Terms of Service | Healing Milestones",
  description: "Terms of Service for Healing Milestones",
};

export default function TermsOfService() {
  return (
    <div className="legal-page">
      <header className="banner" style={{ position: 'relative', top: 0 }}>
        <AuthAwareLogo showConnect={false} />
      </header>

      <main className="legal-main">
        <div className="glass-card legal-content">
          <h1 className="legal-title">Terms of Service</h1>
          <p className="legal-last-updated">Last Updated: December 22, 2026</p>
          
          <div className="legal-body">
            <h2>1. Agreement to Terms</h2>
            <p>By accessing or using Healing Milestones (operated by <strong>GenesisApps</strong>), including our mobile app, website (<code>healingmilestones.in</code>), and Vehicle Safety QR Tags, you agree to be bound by these Terms of Service and all applicable laws and regulations.</p>

            <h2>2. User Content &amp; Conduct</h2>
            <p>Our platform allows users to post stories, milestones, and comments. You retain all rights in, and are solely responsible for, the User Content you post to Healing Milestones.</p>
            <ul>
              <li>You agree not to post any content that is abusive, threatening, defamatory, obscene, or otherwise objectionable.</li>
              <li>You agree to respect the privacy and boundaries of other community members.</li>
              <li><strong>Verification Badges:</strong> If you apply for a professional or organizational verification badge, you must provide accurate and current credentials. We reserve the right to revoke a verification badge at any time if we determine the credentials provided are false, or if your conduct violates community guidelines.</li>
              <li>We reserve the right to remove any content or terminate accounts that violate these terms.</li>
            </ul>

            <h2>3. Vehicle Safety QR Tags, Masked Calling &amp; Payments</h2>
            <ul>
              <li><strong>Responsible Use:</strong> Vehicle Safety QR Tags and emergency (ICE) contact features are intended strictly for parking assistance, safety alerts, and genuine road/medical emergencies. Harassment, spam alerts, or misuse of masked calling is strictly prohibited and may result in permanent suspension.</li>
              <li><strong>Masked Calls &amp; Credits:</strong> Masked voice calling is powered by third-party telecom infrastructure (Twilio) and depends on carrier availability and active Privacy Shield call credits. We do not guarantee uninterrupted cellular or VoIP connectivity and are not a substitute for official emergency numbers (such as 112 / 108 / 100).</li>
              <li><strong>Payments, Shipping &amp; Refunds:</strong> All purchases of Privacy Shield plans, call/slot top-ups, and physical QR stickers are processed in INR via Razorpay. Physical sticker dispatch, delivery timelines, cancellations, and refunds are governed by our <Link href="/refund" style={{ color: '#D4AF37' }}>Refund &amp; Shipping Policy</Link>.</li>
            </ul>

            <h2>4. Intellectual Property</h2>
            <p>The Service and its original content (excluding User Content), features, and functionality are and will remain the exclusive property of Healing Milestones and its licensors.</p>

            <h2>5. Medical Disclaimer &amp; No Duty of Care</h2>
            <p>Healing Milestones is a platform for sharing personal journeys and community support. It is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.</p>
            <p><strong>Important Notice Regarding Medical Professionals:</strong> Healing Milestones is a consumer application acting as a digital journal. Following a user&apos;s journey—even if done by a medical professional or initiated via a shared QR code—does <strong>not</strong> constitute medical monitoring, remote patient monitoring (RPM), or an active doctor-patient relationship. Healthcare providers using the app are not obligated to monitor user posts for medical emergencies. If you are experiencing a medical emergency, you must immediately contact emergency services or your healthcare clinic directly.</p>

            <h2>6. Limitations</h2>
            <p>In no event shall Healing Milestones, GenesisApps, or its suppliers be liable for any indirect, incidental, or consequential damages arising out of the use or inability to use the Services or Vehicle Safety QR Tags.</p>

            <h2>7. Contact Information</h2>
            <p>If you have any questions about these Terms, please email us at <a href="mailto:admin@healingmilestones.in" style={{ color: '#D4AF37' }}>admin@healingmilestones.in</a> or visit our <Link href="/contact" style={{ color: '#D4AF37' }}>Contact Page</Link>.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
