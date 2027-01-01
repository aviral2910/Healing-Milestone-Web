import Link from "next/link";
import { MonitorSmartphone, ExternalLink, Users, ShoppingBag } from "lucide-react";
import StoryCard from "@/components/StoryCard";
import StoriesCarousel from "@/components/StoriesCarousel";
import AuthAwareLogo from '@/components/AuthAwareLogo';
import NavbarActions from '@/components/NavbarActions';


async function getFeaturedStories() {
  try {
    const response = await fetch('https://healing-milestones-api.onrender.com/api/stories/?limit=5', {
      next: { revalidate: 60 } // Revalidate every minute
    });
    
    if (!response.ok) {
      console.error("Failed to fetch stories from FastAPI");
      return [];
    }
    
    const data = await response.json();
    return data.items.map((story: any) => ({
      id: story.id,
      mainImage: story.mainImage || null,
      heading: story.heading || null,
      description: story.shortDescription || story.description || null
    }));
  } catch (error) {
    console.error("Error fetching featured stories:", error);
    return [];
  }
}

export const revalidate = 60;

export default async function Home() {
  const featuredStories = await getFeaturedStories();

  return (
    <div className="home-wrapper">
      {/* 1. Header / Navbar */}
      <header className="banner">
        <AuthAwareLogo showConnect={false} />
        <NavbarActions />
      </header>

      {/* 2. Hero Section */}
      <main className="hero-section">
        <div className="hero-content">
          <div className="hero-badge"><span className="gold-gradient-text">Discover Hope</span></div>
          <h1 className="hero-title">
            Every Step Forward <br />
            <span className="text-gold">is a Milestone</span>
          </h1>
          <p className="hero-subtitle">
            Embrace positive thinking and celebrate your emotional and mental wellness journey. 
            You are never alone on the path to healing.
          </p>
          
          <div className="app-buttons">
            <button className="nav-btn disabled hero-store-btn" disabled>
              <div className="btn-icon">🤖</div>
              <div className="btn-text">
                <span className="small">Coming Soon</span>
                <span className="large">Google Play</span>
              </div>
            </button>
            <button className="nav-btn disabled hero-store-btn" disabled>
              <div className="btn-icon">🍏</div>
              <div className="btn-text">
                <span className="small">Coming Soon</span>
                <span className="large">App Store</span>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* 3. Featured Stories Section */}
      {featuredStories.length > 0 && (
        <section className="featured-stories-section">
          <h2 className="section-title">Stories of <span className="text-gold">Hope</span></h2>
          <p className="section-subtitle">Read real milestones shared by our community.</p>
          
          <StoriesCarousel 
            stories={featuredStories.map((story: any) => ({
              id: story.id,
              mainImage: story.mainImage || null,
              heading: story.heading || null,
              description: story.description || null
            }))} 
          />
        </section>
      )}

      {/* 4. Share Your Journey Section */}
      <section className="share-journey-section">
        <h2 className="section-title">
          Inspire Others with Your <span className="text-gold">Milestones</span>
        </h2>
        <p className="section-subtitle">
          Every path is unique, but no one has to walk it alone. By sharing your milestones—no matter how small—you inspire hope and light the way for others in our community.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Link href="/share-intro" className="share-journey-cta">
            Share Your Journey ➔
          </Link>
        </div>
      </section>

      {/* 5. Community Section */}
      {/* HM Connect Section */}
      <section className="share-journey-section" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(250, 204, 21, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto', color: 'var(--primary)' }}>
            <Users size={32} />
          </div>
          <h2 className="section-title">Healing Milestones <span className="text-gold">Connect</span></h2>
          <p className="section-subtitle">
            Your secure portal for managing and tracking health journeys. Whether you're tracking your own milestones, staying updated on a loved one, or managing a patient roster, HM Connect brings it all together in one place.
          </p>
          <div style={{ marginTop: '2.5rem' }}>
            <Link href="/connect" className="download-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              Open HM Connect <ExternalLink size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Official Store Section */}
      <section className="share-journey-section" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(250, 204, 21, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto', color: 'var(--primary)' }}>
            <ShoppingBag size={30} />
          </div>
          <h2 className="section-title">Healing Milestones <span className="text-gold">Store</span></h2>
          <p className="section-subtitle">
            Explore practical safety and everyday care products crafted for real life—starting with our waterproof Vehicle Safety &amp; Privacy QR Tag for cars and bikes (masked calls + emergency ICE, starting at ₹99).
          </p>
          <div style={{ marginTop: '2.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
            <Link href="/store" className="download-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              Visit Store <ExternalLink size={18} />
            </Link>
            <Link href="/tag" className="nav-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '24px', fontSize: '0.95rem', fontWeight: 700, textDecoration: 'none' }}>
              Order Vehicle QR Tag
            </Link>
          </div>
        </div>
      </section>

      {/* Web Sync Section */}
      <section className="share-journey-section" style={{ backgroundColor: '#0f0f11', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(250, 204, 21, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto', color: 'var(--primary)' }}>
            <MonitorSmartphone size={32} />
          </div>
          <h2 className="section-title">See it on the <span className="text-gold">Big Screen</span></h2>
          <p className="section-subtitle">
            Instantly share a selected Journey, Story, or Health Snapshot with your doctor or family on any screen. Your account stays safely on your phone, ensuring complete privacy. No logins, no link sharing—just scan to share, and the screen automatically clears when you're done.
          </p>
          <div style={{ marginTop: '2.5rem' }}>
            <Link href="/web" className="download-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              Open Web Sync <ExternalLink size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="community-section">
        <div className="community-container">
          <h2 className="section-title">Join Our <span className="text-gold">Community</span></h2>
          <p className="section-subtitle">
            Connect with others, share your experiences, and find daily inspiration in our safe and supportive groups.
          </p>
          <div className="community-cards">
            <a href="https://t.me/+Ex7lEfq3s-U5Nzk1" target="_blank" rel="noopener noreferrer" className="glass-card community-link">
              <div className="community-icon telegram">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/telegram.svg" alt="Telegram Logo" style={{ width: "64px", height: "64px" }} />
              </div>
              <h3>Telegram Group</h3>
              <p>Join the conversation and connect globally.</p>
            </a>
            <a href="https://chat.whatsapp.com/JN3iZDXnVb9HgkbbEGwzv4?mode=gi_t" target="_blank" rel="noopener noreferrer" className="glass-card community-link">
              <div className="community-icon whatsapp">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/whatsapp.svg" alt="WhatsApp Logo" style={{ width: "64px", height: "64px" }} />
              </div>
              <h3>WhatsApp Group</h3>
              <p>Get daily updates and share your milestones.</p>
            </a>
            <a href="https://www.instagram.com/healingmilestones/" target="_blank" rel="noopener noreferrer" className="glass-card community-link">
              <div className="community-icon instagram">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/instagram.svg" alt="Instagram Logo" style={{ width: "64px", height: "64px" }} />
              </div>
              <h3>Instagram</h3>
              <p>Follow us for daily inspiration.</p>
            </a>
          </div>
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="home-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="banner-title" style={{ color: "var(--text-secondary)" }}>
              <div style={{ letterSpacing: '0.7px' }}>HEALING</div>
              <div style={{ letterSpacing: '0.2px' }}>MILESTONES</div>
            </div>
            <p className="footer-tagline">Nurturing hope and positivity, one milestone at a time.</p>
          </div>
          <div className="footer-links">
            <Link href="/awareness" className="gold-gradient-text" style={{ fontWeight: 'bold' }}>Emergency Care</Link>
            <Link href="/store" className="gold-gradient-text" style={{ fontWeight: 'bold' }}>Store</Link>
            <Link href="/tag" className="gold-gradient-text" style={{ fontWeight: 'bold' }}>Vehicle QR Tags</Link>
            <Link href="/connect" className="gold-gradient-text" style={{ fontWeight: 'bold' }}>HM Connect</Link>
            <Link href="/web" className="gold-gradient-text" style={{ fontWeight: 'bold' }}>Web Sync</Link>
            <Link href="/help">Help &amp; Support</Link>
            <Link href="/refund">Refund &amp; Shipping</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/contact">Contact Us</Link>
          </div>
        </div>
        <div className="footer-bottom">
          &copy; {new Date().getFullYear()} Healing Milestones &bull; Operated by GenesisApps. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
