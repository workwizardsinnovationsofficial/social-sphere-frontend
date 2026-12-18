import { Moon, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { BrandLogo } from '../ui/BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();

const PUBLIC_NAV = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
] as const;

type SectionId = (typeof PUBLIC_NAV)[number]['id'];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const { resolvedTheme, toggleLightDark } = useThemeStore();
  const session = useAuthStore((s) => s.session);
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const isLoginPage = location.pathname === '/login';

  useEffect(() => {
    if (!isLanding) return;

    const hashId = location.hash.replace('#', '') as SectionId;
    if (PUBLIC_NAV.some((item) => item.id === hashId)) {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [isLanding, location.hash]);

  useEffect(() => {
    if (!isLanding) return;

    const sections = PUBLIC_NAV.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [isLanding]);

  const handleSectionClick = (id: SectionId) => {
    if (isLanding) {
      setActiveSection(id);
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`/#${id}`);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--fg-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur">
        <div className="flex h-20 w-full items-center justify-between gap-6 px-6 sm:px-10 lg:px-14">
          <button
            type="button"
            onClick={() => handleSectionClick('home')}
            className="text-left"
            aria-label="SOCIAL SPHERE Home"
          >
            <BrandLogo />
          </button>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            {PUBLIC_NAV.map((item) => {
              const isActive = isLanding && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSectionClick(item.id)}
                  className={`relative py-2 text-base font-medium transition-colors ${
                    isActive
                      ? 'border-b-2 border-[var(--accent)] text-[var(--fg-ink)]'
                      : 'border-b-2 border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleLightDark}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
            >
              {resolvedTheme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            {session ? (
              <button
                type="button"
                onClick={() => navigate('/app/dashboard')}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2.5 text-base font-semibold text-[#1B1B1B] transition hover:opacity-90"
              >
                Open Workspace
              </button>
            ) : (
              <>
                {!isLoginPage && (
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-5 py-2.5 text-base font-medium text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
                  >
                    Login
                  </Link>
                )}
                <Link
                  to="/register"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2.5 text-base font-semibold text-[#1B1B1B] transition hover:opacity-90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center md:hidden">
            {session ? (
              <button
                type="button"
                onClick={() => navigate('/app/dashboard')}
                className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B]"
              >
                Open Workspace
              </button>
            ) : (
              !isLoginPage && (
                <Link
                  to="/login"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[var(--border-strong)] px-3.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
                >
                  Login
                </Link>
              )
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {isLanding && (
        <footer className="border-t border-[var(--border-subtle)] bg-[#1B1B1B] text-[#F4F1E9]">
        <div className="w-full px-4 py-12 sm:px-10 sm:py-16 lg:px-14">
          <div className="mx-auto flex max-w-md flex-col items-center space-y-3 text-center">
            <BrandLogo to="/" inverted />
            <p className="text-xs leading-relaxed text-[rgba(244, 241, 233,0.72)] sm:text-sm">
              One idea. Every platform. Smarter social media management for creators, teams, and growing brands.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 sm:mt-10 sm:gap-8">
            <div>
              <h3 className="text-[10px] font-semibold tracking-wider text-[#7FB23A] uppercase sm:text-xs">
                Product
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[rgba(244, 241, 233,0.75)] sm:mt-3 sm:space-y-2 sm:text-sm">
                <li>
                  <button type="button" onClick={() => handleSectionClick('features')} className="hover:text-[#F4F1E9]">
                    Features
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSectionClick('pricing')} className="hover:text-[#F4F1E9]">
                    Pricing
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSectionClick('about')} className="hover:text-[#F4F1E9]">
                    About
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSectionClick('contact')} className="hover:text-[#F4F1E9]">
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[10px] font-semibold tracking-wider text-[#7FB23A] uppercase sm:text-xs">
                Workspace
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[rgba(244, 241, 233,0.75)] sm:mt-3 sm:space-y-2 sm:text-sm">
                <li><Link to="/login" className="hover:text-[#F4F1E9]">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-[#F4F1E9]">Create Account</Link></li>
                <li><Link to="/forgot-password" className="hover:text-[#F4F1E9]">Forgot Password</Link></li>
                <li><Link to="/app/dashboard" className="hover:text-[#F4F1E9]">Open Workspace</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-[10px] font-semibold tracking-wider text-[#7FB23A] uppercase sm:text-xs">
                Security &amp; Scale
              </h3>
              <p className="mt-2.5 text-[10px] leading-relaxed text-[rgba(244, 241, 233,0.68)] sm:mt-3 sm:text-xs">
                OAuth-ready channel permissions, platform-native AI content adaptation, and unified inbox workflows built for modern social teams.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(244, 241, 233,0.14)] pt-5 text-[10px] text-[rgba(244, 241, 233,0.65)] sm:mt-10 sm:pt-6 sm:text-xs">
            <p>© {CURRENT_YEAR} SOCIAL SPHERE. All rights reserved.</p>
            <div className="flex items-center gap-3 sm:gap-4">
              <Link to="/terms" className="transition hover:text-[#F4F1E9]">
                Terms &amp; Conditions
              </Link>
              <Link to="/privacy" className="transition hover:text-[#F4F1E9]">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
        </footer>
      )}
    </div>
  );
}
