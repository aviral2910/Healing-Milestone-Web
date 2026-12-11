"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Download,
  HeartPulse,
  Menu,
  MonitorSmartphone,
  QrCode,
  Users,
  X,
} from "lucide-react";

const navItems = [
  {
    href: "/awareness",
    label: "Emergency Care",
    description: "Emergency guides & 110 BPM CPR Coach",
    icon: HeartPulse,
    highlight: false,
  },
  {
    href: "/tag",
    label: "Vehicle QR Tags",
    description: "Windshield safety QR & privacy alerts",
    icon: QrCode,
    highlight: false,
  },
  {
    href: "/download",
    label: "Download App",
    description: "Android APK • Play Store soon",
    icon: Download,
    highlight: true,
  },
  {
    href: "/connect",
    label: "HM Connect",
    description: "Caregiver & family circle",
    icon: Users,
    highlight: false,
  },
  {
    href: "/web",
    label: "Web Sync",
    description: "Sync with desktop browser",
    icon: MonitorSmartphone,
    highlight: false,
  },
];

export default function NavbarActions() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="navbar-actions" ref={menuRef}>
      {/* Desktop horizontal pills */}
      <nav className="desktop-nav" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-btn${item.highlight ? " nav-btn-gold" : ""}`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile dropdown trigger */}
      <div className="mobile-nav">
        <button
          type="button"
          className={`mobile-menu-trigger${isOpen ? " is-open" : ""}`}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? <X size={18} /> : <Menu size={18} />}
          <span>Menu</span>
          <ChevronDown
            size={15}
            className={`mobile-menu-chevron${isOpen ? " rotated" : ""}`}
          />
        </button>

        {isOpen && (
          <div className="mobile-dropdown" role="menu">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  className={`mobile-dropdown-item${
                    item.highlight ? " is-highlight" : ""
                  }`}
                  onClick={() => setIsOpen(false)}
                >
                  <span className="mobile-dropdown-icon">
                    <Icon size={18} />
                  </span>
                  <span className="mobile-dropdown-text">
                    <span className="mobile-dropdown-title">{item.label}</span>
                    <span className="mobile-dropdown-sub">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
