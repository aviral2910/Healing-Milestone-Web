import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from "@/components/AuthAwareLogo";

export const metadata: Metadata = {
  title: "Download App | Healing Milestones",
  description:
    "Download the official Healing Milestones Android app early access APK. Coming very soon to Google Play Store.",
};

const installSteps = [
  <>
    Tap <strong>Download Android App (.apk)</strong> above.
  </>,
  <>
    Open the downloaded <strong>HealingMilestones.apk</strong> file from your
    browser or Notifications bar.
  </>,
  <>
    If Android asks, tap <strong>Settings &rarr; Allow from this source</strong>,
    then tap <strong>Install</strong>.
  </>,
];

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
            <span>Coming Very Soon on Google Play Store</span>
          </div>

          <h1 className="legal-title" style={{ marginBottom: "8px" }}>
            Download Healing Milestones
          </h1>
          <p className="legal-last-updated" style={{ marginBottom: "20px" }}>
            Early Access Android Release (v1.0.0) &bull; Official Signed Build
          </p>

          <div className="legal-body" style={{ textAlign: "left" }}>
            <p style={{ textAlign: "center", lineHeight: 1.65 }}>
              Our Google Play Store listing is currently in final review and
              testing, and will be available on the Play Store{" "}
              <strong>very soon</strong>. In the meantime, you can install the
              official, signed Android app directly right here!
            </p>

            <div
              style={{
                margin: "24px 0 28px",
                padding: "22px 20px",
                borderRadius: "16px",
                background: "rgba(213, 179, 66, 0.08)",
                border: "1px solid rgba(213, 179, 66, 0.28)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
                textAlign: "center",
              }}
            >
              <a
                href="/downloads/healing-milestones.apk"
                download="HealingMilestones.apk"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  padding: "14px 28px",
                  borderRadius: "999px",
                  background: "linear-gradient(135deg, #e8c75e 0%, #c89d2b 100%)",
                  color: "#111111",
                  fontWeight: 700,
                  fontSize: "1.05rem",
                  textDecoration: "none",
                  boxShadow: "0 8px 24px rgba(213, 179, 66, 0.28)",
                }}
              >
                <span>Download Android App (.apk)</span>
              </a>
              <span style={{ fontSize: "0.85rem", opacity: 0.78 }}>
                Android 7.0+ &bull; Signed by Genesis Apps &bull; Google Play
                version coming soon
              </span>
            </div>

            <h2 style={{ textAlign: "left", marginBottom: "14px" }}>
              How to Install on Android
            </h2>
            <ol
              style={{
                listStyle: "none",
                padding: 0,
                margin: "0 0 28px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {installSteps.map((step, index) => (
                <li
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                    textAlign: "left",
                    lineHeight: 1.55,
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      width: "26px",
                      height: "26px",
                      borderRadius: "50%",
                      background: "rgba(213, 179, 66, 0.16)",
                      border: "1px solid rgba(213, 179, 66, 0.42)",
                      color: "#e6c65c",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginTop: "2px",
                    }}
                  >
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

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

            <p
              style={{
                marginTop: "24px",
                fontSize: "0.9rem",
                opacity: 0.85,
                textAlign: "center",
              }}
            >
              Using iPhone or prefer the browser?{" "}
              <Link href="/">Explore Healing Milestones on the web</Link>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
