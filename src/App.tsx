import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { BillingPage } from './pages/app/BillingPage';
import { CheckoutPage } from './pages/app/CheckoutPage';
import { CommentsPage } from './pages/app/CommentsPage';
import { ConnectedAccountsPage } from './pages/app/ConnectedAccountsPage';
import { ConnectsPage } from './pages/app/ConnectsPage';
import { DashboardPage } from './pages/app/DashboardPage';
import { DmsPage } from './pages/app/DmsPage';
import { HistoryPage } from './pages/app/HistoryPage';
import { InstagramInsightsPage } from './pages/app/InstagramInsightsPage';
import { NotificationsPage } from './pages/app/NotificationsPage';
import { PostingPage } from './pages/app/PostingPage';
import { ProfilePage } from './pages/app/ProfilePage';
import { SchedulingPage } from './pages/app/SchedulingPage';
import { SettingsPage } from './pages/app/SettingsPage';
import { AboutPage } from './pages/public/AboutPage';
import { AuthCallbackPage } from './pages/public/AuthCallbackPage';
import { ConnectionCallbackPage } from './pages/public/ConnectionCallbackPage';
import { ContactPage } from './pages/public/ContactPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { PricingPage } from './pages/public/PricingPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { TermsPage } from './pages/public/TermsPage';
import { VerifyEmailPage } from './pages/public/VerifyEmailPage';
import { VerifyTwoFactorPage } from './pages/public/VerifyTwoFactorPage';
import { subscribeEmailVerifiedSync, useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { useToastStore } from './store/toastStore';

function ProtectedAppLayout() {
  const session = useAuthStore((s) => s.session);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const location = useLocation();

  if (!hasInitialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-xs text-[var(--fg-muted)]">
        Loading workspace...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function QueryPreservingRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);
  return null;
}

export function App() {
  const syncFromSystemOrStorage = useThemeStore((s) => s.syncFromSystemOrStorage);
  const initSession = useAuthStore((s) => s.initSession);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const applyVerifiedUser = useAuthStore((s) => s.applyVerifiedUser);
  const addToast = useToastStore((s) => s.addToast);
  const notifiedVerifiedRef = useRef(false);

  useEffect(() => {
    void initSession();
  }, [initSession]);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('socialsphere:just-verified-toast') === '1') {
        window.sessionStorage.removeItem('socialsphere:just-verified-toast');
        addToast({
          title: 'Email verified successfully!',
          description: 'All account features are now unlocked.',
          variant: 'success',
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, [addToast]);

  useEffect(() => {
    const reloadOpenTabAfterVerification = () => {
      try {
        window.sessionStorage.setItem('socialsphere:just-verified-toast', '1');
      } catch {
        // Ignore storage errors
      }
      const p = window.location.pathname;
      if (p === '/verify-email' || p === '/login' || p === '/register') {
        window.location.replace('/app/dashboard?verified=true');
        return;
      }
      window.location.reload();
    };

    const handleCrossTabVerified = async (verifiedUser?: Parameters<typeof applyVerifiedUser>[0]) => {
      if (window.location.pathname === '/verify-email' && window.location.search.includes('token=')) {
        return;
      }
      const wasUnverified = useAuthStore.getState().session?.isVerified === false;
      if (verifiedUser) {
        applyVerifiedUser(verifiedUser);
      }
      const next = await refreshSession();
      if ((wasUnverified || verifiedUser) && (next?.isVerified || verifiedUser?.is_verified)) {
        if (!notifiedVerifiedRef.current) {
          notifiedVerifiedRef.current = true;
          reloadOpenTabAfterVerification();
        }
      }
    };

    const unsubscribeSync = subscribeEmailVerifiedSync(
      (verifiedUser) => {
        void handleCrossTabVerified(verifiedUser);
      },
      () => {
        useAuthStore.setState({
          session: null,
          user: null,
          verificationModalOpen: false,
        });
      },
    );

    const handleTabFocusSync = async () => {
      if (window.location.pathname === '/verify-email') return;
      const current = useAuthStore.getState().session;
      if (!current || current.isVerified) return;
      const next = await refreshSession();
      if (next?.isVerified && !notifiedVerifiedRef.current) {
        notifiedVerifiedRef.current = true;
        reloadOpenTabAfterVerification();
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void handleTabFocusSync();
      }
    };
    const onFocus = () => {
      void handleTabFocusSync();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      unsubscribeSync();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [applyVerifiedUser, refreshSession]);

  useEffect(() => {
    syncFromSystemOrStorage();

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMediaChange = () => syncFromSystemOrStorage();
    const onStorageChange = (e: StorageEvent) => {
      if (e.key === 'social-sphere:theme-mode' || e.key === null) {
        syncFromSystemOrStorage();
      }
    };

    mq?.addEventListener?.('change', onMediaChange);
    window.addEventListener('storage', onStorageChange);

    return () => {
      mq?.removeEventListener?.('change', onMediaChange);
      window.removeEventListener('storage', onStorageChange);
    };
  }, [syncFromSystemOrStorage]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-2fa" element={<VerifyTwoFactorPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/connections/callback" element={<ConnectionCallbackPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* Backend redirect compatibility aliases */}
        <Route path="/dashboard" element={<QueryPreservingRedirect to="/app/dashboard" />} />
        <Route path="/connections" element={<QueryPreservingRedirect to="/app/connects" />} />

        {/* Full-Window Checkout Route (outside AppShell) */}
        <Route path="/app/checkout" element={<CheckoutPage />} />

        {/* Protected Application Routes */}
        <Route path="/app" element={<ProtectedAppLayout />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="dms" element={<DmsPage />} />
          <Route path="comments" element={<CommentsPage />} />
          <Route path="connects" element={<ConnectsPage />} />
          <Route path="connects/accounts" element={<ConnectedAccountsPage />} />
          <Route path="posting" element={<PostingPage />} />
          <Route path="scheduling" element={<SchedulingPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="history/insights/:publicationId" element={<InstagramInsightsPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </BrowserRouter>
  );
}

export default App;
