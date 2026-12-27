import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Identity Architecture & Governance Consulting',
  description: 'Enterprise identity architecture, assessment, and migration planning across cloud and legacy environments.',
  keywords: 'identity architecture, IAM consulting, Entra ID, Okta migration, AWS IAM Identity Center, identity governance'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <header className="site-header" role="banner">
          <div className="container nav-container">
            <Link href="/" className="site-logo">
              Identity Delivery Platform
            </Link>

            <nav role="navigation" aria-label="Main Navigation">
              <ul className="nav-links">
                <li><Link href="/services">Services</Link></li>
                <li><Link href="/approach">Approach</Link></li>
                <li><Link href="/technologies">Technologies</Link></li>
                <li><Link href="/about">About</Link></li>
                <li><Link href="/contact" className="btn btn-primary">Contact</Link></li>
              </ul>
            </nav>
          </div>
        </header>

        <main id="main-content" role="main">
          {children}
        </main>

        <footer className="site-footer" role="contentinfo">
          <div className="container">
            <div className="footer-grid">
              <div className="footer-col">
                <h4>Services</h4>
                <ul>
                  <li><Link href="/services/assessment">Identity Assessment</Link></li>
                  <li><Link href="/services/architecture">Identity Architecture</Link></li>
                  <li><Link href="/services/migration">Migration Planning</Link></li>
                  <li><Link href="/services/governance">Governance & Retainers</Link></li>
                </ul>
              </div>
              <div className="footer-col">
                <h4>Firm & Delivery</h4>
                <ul>
                  <li><Link href="/approach">Delivery Approach</Link></li>
                  <li><Link href="/technologies">Supported Technologies</Link></li>
                  <li><Link href="/about">About the Firm</Link></li>
                  <li><Link href="/contact">Inquiries & Briefings</Link></li>
                </ul>
              </div>
              <div className="footer-col">
                <h4>Trust & Legal</h4>
                <ul>
                  <li><Link href="/trust">Security & Architecture</Link></li>
                  <li><Link href="/privacy">Privacy Notice</Link></li>
                  <li><Link href="/terms">Terms of Engagement</Link></li>
                </ul>
              </div>
            </div>
            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <p>&copy; {new Date().getFullYear()} Identity Architecture & Governance Practice. All rights reserved.</p>
              <p>Independent identity delivery consultancy. No vendor commission agreements.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
