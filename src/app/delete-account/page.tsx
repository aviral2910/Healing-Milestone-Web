import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from "@/components/AuthAwareLogo";

export const metadata: Metadata = {
  title: "Delete Account | Healing Milestones",
  description:
    "Instructions to permanently delete your Healing Milestones account and associated data.",
};

export default function DeleteAccountPage() {
  return (
    <div className="legal-page">
      <header className="banner" style={{ position: "relative", top: 0 }}>
        <AuthAwareLogo showConnect={false} />
      </header>

      <main className="legal-main">
        <div className="glass-card legal-content">
          <h1 className="legal-title">Account &amp; Data Deletion</h1>
          <p className="legal-last-updated">
            App: Healing Milestones (Operated by GenesisApps)
          </p>

          <div className="legal-body">
            <h2>1. How to Delete Your Account in the App</h2>
            <p>
              You can permanently delete your Healing Milestones account and all
              associated data directly from the mobile app:
            </p>
            <ul>
              <li>Open the <strong>Healing Milestones</strong> app and sign in.</li>
              <li>Go to <strong>Settings</strong> (from Home or Profile).</li>
              <li>Tap <strong>Delete Account</strong> and confirm your request.</li>
            </ul>

            <h2>2. How to Request Deletion Without App Access</h2>
            <p>
              If you no longer have access to the app, you may request account
              deletion by emailing{" "}
              <a
                href="mailto:admin@healingmilestones.in?subject=Delete%20Account%20Request"
                style={{ color: "#D4AF37" }}
              >
                admin@healingmilestones.in
              </a>{" "}
              from your registered email address (or include your registered
              phone number and username) with the subject{" "}
              <strong>Delete Account Request</strong>.
            </p>

            <h2>3. Data That Is Permanently Deleted</h2>
            <p>
              When your account deletion request is processed, the following data
              is permanently deleted or scrubbed:
            </p>
            <ul>
              <li>Account profile (name, username, email, phone number, profile photo).</li>
              <li>Healing journeys, milestones, stories, time capsules, comments, and chat rooms.</li>
              <li>Medical Vault lab reports, uploaded files/PDFs, and extracted biomarkers.</li>
              <li>Period Cycle Tracker logs, shared Health Snapshots, and HM Connect roster entries.</li>
              <li>Vehicle Safety QR Tag registrations, phone numbers, ICE emergency contacts, tag alerts, and Privacy Shield records (your QR tags are immediately deactivated).</li>
            </ul>

            <h2>4. Data Retention</h2>
            <p>
              Active account data and uploaded files are removed immediately upon
              confirmation. Payment and order invoices (if you purchased physical
              QR stickers or web plans via Razorpay) may be retained solely as
              required by Indian tax and accounting laws. Residual encrypted
              database backups are automatically purged within{" "}
              <strong>30 days</strong>.
            </p>

            <p style={{ marginTop: "20px" }}>
              Need help? Visit our{" "}
              <Link href="/contact" style={{ color: "#D4AF37" }}>
                Contact Page
              </Link>{" "}
              or read our{" "}
              <Link href="/privacy" style={{ color: "#D4AF37" }}>
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
