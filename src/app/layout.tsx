import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata: Metadata = {
  metadataBase: new URL('https://healingmilestones.in'),
  title: "Healing Milestones",
  description: "Share and discover powerful healing stories.",
  openGraph: {
    images: ['/logo.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preconnect"
          href="https://healing-milestones-api.onrender.com"
          crossOrigin="anonymous"
        />
        <link
          rel="dns-prefetch"
          href="https://healing-milestones-api.onrender.com"
        />
      </head>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
