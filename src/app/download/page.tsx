import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from "@/components/AuthAwareLogo";

export const metadata: Metadata = {
  title: "Mobile App Coming Soon | Healing Milestones",
  description:
    "The official Healing Milestones mobile app is coming soon to Google Play Store and Apple App Store.",
};

const features = [
  {
    title: "Healing Stories",
    description:
      "Read and share authentic recovery stories with audio & community support.",
  },
  {
    title: "Milestone Journey",
    description:
      "Track meaningful steps and build your personal recovery timeline.",
  },
  {
    title: "Medical Vault & Biomarkers",
    description:
      "Organize lab reports and track biomarker trends in one place.",
  },
  {
    title: "Vehicle Safety QR Tags",
    description:
      "Receive instant alerts and privacy-protected calls for your car or bike.",
  },
];

export default function DownloadPage() {
  return (
    <div className="legal-page">
      <header className="banner" style={{ position: "relative", top: 0 }}>
        <AuthAwareLogo showConnect={false} />
      </header>

      <main className="legal-main">
        <div
          className="glass-card legal-content"
          style={{ maxWidth: "680px", textAlign: "center" }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(213, 179, 66, 0.14)",
              border: "1px solid rgba(213, 179, 66, 0.42)",
              color: "#e6c65c",
              fontSize: "0.85rem",
              fontWeight: 600,
              marginBottom: "16px",
            }}
          >
            <span>✨</span>
            <span>Coming Soon on Google Play &amp; App Store</span>
          </div>

          <h1 className="legal-title" style={{ marginBottom: "8px" }}>
            Healing Milestones App
          </h1>
          <p className="legal-last-updated" style={{ marginBottom: "20px" }}>
            Android &amp; iOS &bull; Official Store Release Coming Soon
          </p>

          <div className="legal-body" style={{ textAlign: "left" }}>
            <p style={{ textAlign: "center", lineHeight: 1.65 }}>
              Our mobile app is preparing for launch on{" "}
              <strong>Google Play Store</strong> and the{" "}
              <strong>Apple App Store</strong>. Meanwhile, you can use Vehicle
              QR Tags, Emergency Care, and HM Connect directly on the web.
            </p>

            <div
              style={{
                margin: "24px 0 28px",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "12px",
              }}
            >
              <Link
                href="/tag"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 24px",
                  borderRadius: "999px",
                  background: "linear-gradient(135deg, #e8c75e 0%, #c89d2b 100%)",
                  color: "#111111",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  textDecoration: "none",
                }}
              >
                Open Vehicle QR Tags
              </Link>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 24px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255, 255, 255, 0.18)",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  textDecoration: "none",
                }}
              >
                Explore Home
              </Link>
            </div>

            <h2 style={{ textAlign: "left", marginBottom: "14px" }}>
              What&apos;s Inside
            </h2>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {features.map((item) => (
                <li
                  key={item.title}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    textAlign: "left",
                    lineHeight: 1.55,
                  }}
                >
                  <strong style={{ color: "#e6c65c" }}>{item.title}:</strong>{" "}
                  {item.description}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
