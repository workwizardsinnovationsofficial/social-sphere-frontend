import { ArrowLeft, ChevronDown, CreditCard, Info, X } from 'lucide-react';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { SUBSCRIPTION_PLANS } from '../../data/demoPlans';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';

type AppPayProvider = 'apple' | 'google' | 'phonepe';

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
      <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.21 24 12 24z" />
      <path fill="#FBBC05" d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36s.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.88 0 10.36s.37 2.91 1.01 4.19l4.01-3.14z" />
      <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.98-5.22z" />
    </svg>
  );
}

function PhonePeLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#5F259F" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        पे
      </text>
    </svg>
  );
}

const APP_PAY_CONFIG: Record<
  AppPayProvider,
  {
    name: string;
    fieldLabel: string;
    placeholder: string;
    helper: string;
    logo: ReactNode;
  }
> = {
  apple: {
    name: 'Apple Pay',
    fieldLabel: 'Apple ID / Wallet Email',
    placeholder: 'name@icloud.com',
    helper: 'Authorize payment with your linked Apple Wallet card.',
    logo: <AppleLogo />,
  },
  google: {
    name: 'Google Pay',
    fieldLabel: 'Google Pay UPI ID or Mobile',
    placeholder: 'username@okicici or +91 98765 43210',
    helper: 'Approve the collect request in your Google Pay app.',
    logo: <GoogleLogo />,
  },
  phonepe: {
    name: 'PhonePe / UPI',
    fieldLabel: 'PhonePe UPI ID or Mobile',
    placeholder: 'username@ybl or +91 98765 43210',
    helper: 'Approve the payment request in your PhonePe app.',
    logo: <PhonePeLogo />,
  },
};

export function CheckoutPage() {
  const session = useAuthStore((s) => s.session);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const { profile, changeDemoPlan } = useSettingsStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const planId = searchParams.get('plan') === 'business' ? 'business' : 'pro';
  const cycle = searchParams.get('cycle') === 'annual' ? 'annual' : 'monthly';
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[1];

  const [openAppPay, setOpenAppPay] = useState<AppPayProvider | null>(null);
  const [appHandle, setAppHandle] = useState('');

  const [email, setEmail] = useState(profile.email);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [cardName, setCardName] = useState('');
  const [country, setCountry] = useState(profile.country || 'India');
  const [address, setAddress] = useState('');
  const [isBusiness, setIsBusiness] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const viewDetailsBtnRef = useRef<HTMLButtonElement>(null);

  const closeMobileDetails = () => {
    setMobileDetailsOpen(false);
    viewDetailsBtnRef.current?.focus();
  };

  if (!hasInitialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-xs text-[var(--fg-muted)]">
        Loading checkout...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const unitPrice = cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
  const totalAmount = cycle === 'annual' ? unitPrice * 12 : unitPrice;

  const activatePlan = (methodLabel: string) => {
    changeDemoPlan(plan.id, cycle);
    addToast({
      title: `${plan.name} Plan Activated`,
      description: `Subscribed via ${methodLabel} (${cycle}).`,
      variant: 'success',
    });
    navigate('/app/billing');
  };

  const handleAppPayToggle = (provider: AppPayProvider) => {
    if (openAppPay === provider) {
      setOpenAppPay(null);
      setAppHandle('');
      return;
    }
    setOpenAppPay(provider);
    setAppHandle(provider === 'apple' ? email : '');
  };

  const handleAppPayConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (!openAppPay) return;
    if (!appHandle.trim()) {
      addToast({
        title: `Enter ${APP_PAY_CONFIG[openAppPay].name} details`,
        description: `Please provide your ${APP_PAY_CONFIG[openAppPay].fieldLabel.toLowerCase()}.`,
        variant: 'error',
      });
      return;
    }
    activatePlan(APP_PAY_CONFIG[openAppPay].name);
  };

  const handleCardSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !cardName.trim() ||
      cardNumber.replace(/\s+/g, '').length < 12 ||
      !cardExpiry.trim() ||
      cardCvc.trim().length < 3
    ) {
      addToast({
        title: 'Incomplete card details',
        description: 'Please enter card number, expiry (MM / YY), CVC, and cardholder name.',
        variant: 'error',
      });
      return;
    }
    activatePlan('Credit Card');
  };

  const orderBreakdown = (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-[11px] font-bold text-[#141414]">
            SS
          </span>
          <div>
            <p className="text-sm font-semibold">{plan.name} Plan</p>
            <p className="text-xs text-white/55">
              Qty 1, {cycle === 'annual' ? 'Billed annually' : 'Billed monthly'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">${totalAmount.toFixed(2)}</p>
          {cycle === 'annual' && (
            <p className="text-[11px] text-white/55">${unitPrice}/mo per workspace</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-white/80">Subtotal</span>
        <span className="font-medium">${totalAmount.toFixed(2)}</span>
      </div>

      <div className="flex items-center justify-between border-b border-white/10 pb-4 text-sm">
        <span className="inline-flex items-center gap-1.5 text-white/55">
          Tax <Info size={13} />
        </span>
        <span className="text-xs text-white/55">Enter address to calculate</span>
      </div>

      <div className="flex items-center justify-between text-sm font-semibold">
        <span>Total due today</span>
        <span>${totalAmount.toFixed(2)}</span>
      </div>
    </>
  );

  return (
    <div className="grid min-h-dvh w-full lg:grid-cols-2">
      {/* Left Dark Summary Column */}
      <div className="flex flex-col justify-between bg-[#141414] px-6 py-6 text-white sm:px-12 lg:px-16 lg:py-12">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/app/billing')}
              aria-label="Back to Plans & Billing"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={16} />
            </button>
            <BrandLogo inverted />
          </div>

          {/* Mobile Centered Summary (matches Pic 2, no top-right Details) */}
          <div className="mt-6 flex flex-col items-center text-center lg:hidden">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-xl font-extrabold tracking-tight text-[#141414] shadow-md">
              SS
            </span>
            <p className="mt-4 text-sm text-white/75">Subscribe to Social Sphere {plan.name}</p>
            <div className="mt-1 flex items-baseline justify-center gap-1.5">
              <span className="text-3xl font-bold tracking-tight">${totalAmount.toFixed(2)}</span>
              <span className="text-xs text-white/65">
                per {cycle === 'annual' ? 'year' : 'month'}
              </span>
            </div>
            <button
              ref={viewDetailsBtnRef}
              type="button"
              onClick={() => setMobileDetailsOpen((v) => !v)}
              aria-expanded={mobileDetailsOpen}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <span>View details</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${mobileDetailsOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {/* Desktop Full Summary */}
          <div className="hidden lg:block">
            <div className="mt-8">
              <p className="text-sm text-white/70">Subscribe to Social Sphere {plan.name}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight">${totalAmount.toFixed(2)}</span>
                <span className="text-xs leading-tight text-white/60">
                  per
                  <br />
                  {cycle === 'annual' ? 'year' : 'month'}
                </span>
              </div>
            </div>

            <div className="mt-8 space-y-4">{orderBreakdown}</div>
          </div>
        </div>
      </div>

      {/* Mobile Top Slide-Down Order Details */}
      <div
        inert={!mobileDetailsOpen}
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileDetailsOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          onClick={closeMobileDetails}
          className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
            mobileDetailsOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          role="dialog"
          aria-label="Order details"
          className={`relative z-10 w-full rounded-b-2xl border-b border-white/15 bg-[#141414] px-6 py-6 text-white shadow-2xl transition-transform duration-300 ease-out ${
            mobileDetailsOpen ? 'translate-y-0' : '-translate-y-full'
          }`}
        >
          <div className="mx-auto max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BrandLogo inverted />
              </div>
              <button
                type="button"
                onClick={closeMobileDetails}
                aria-label="Close order details"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 pt-2">{orderBreakdown}</div>
          </div>
        </div>
      </div>

      {/* Right White Payment Column */}
      <div className="flex items-center bg-white px-6 py-8 text-[#1B1B1B] sm:px-12 lg:px-16 lg:py-10">
        <div className="mx-auto w-full max-w-md space-y-4 lg:ml-8 lg:mr-auto">
          {/* Express App Pay */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleAppPayToggle(openAppPay ?? 'apple')}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#BBE89B] px-4 text-sm font-semibold text-[#141414] transition hover:bg-[#AEDF8B]"
            >
              {openAppPay ? APP_PAY_CONFIG[openAppPay].logo : APP_PAY_CONFIG.apple.logo}
              <span>{openAppPay ? APP_PAY_CONFIG[openAppPay].name : 'Apple Pay'}</span>
            </button>

            <div className="grid grid-cols-3 gap-2">
              {(['apple', 'google', 'phonepe'] as AppPayProvider[]).map((provider) => (
                <button
                  key={provider}
                  type="button"
                  onClick={() => handleAppPayToggle(provider)}
                  className={`inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-lg border px-1.5 text-[11px] font-semibold transition sm:min-h-8 sm:gap-1.5 sm:px-2 sm:text-xs ${
                    openAppPay === provider
                      ? 'border-[#8FC86A] bg-[#BBE89B] text-[#141414]'
                      : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#404040] hover:bg-[#F0F0F0]'
                  }`}
                >
                  <span className="shrink-0">{APP_PAY_CONFIG[provider].logo}</span>
                  <span className="truncate">{APP_PAY_CONFIG[provider].name}</span>
                </button>
              ))}
            </div>

            {openAppPay && (
              <form
                onSubmit={handleAppPayConfirm}
                className="space-y-2.5 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#1B1B1B]">
                    {APP_PAY_CONFIG[openAppPay].name} Details
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpenAppPay(null)}
                    className="text-[11px] font-medium text-[#737373] hover:text-[#1B1B1B]"
                  >
                    Close
                  </button>
                </div>
                <p className="text-[11px] text-[#525252]">{APP_PAY_CONFIG[openAppPay].helper}</p>
                <div>
                  <label htmlFor="app-pay-handle" className="mb-1 block text-[11px] font-medium text-[#525252]">
                    {APP_PAY_CONFIG[openAppPay].fieldLabel}
                  </label>
                  <input
                    id="app-pay-handle"
                    type="text"
                    value={appHandle}
                    onChange={(e) => setAppHandle(e.target.value)}
                    placeholder={APP_PAY_CONFIG[openAppPay].placeholder}
                    className="h-9 w-full rounded-lg border border-[#D4D4D4] bg-white px-3 text-xs text-[#1B1B1B] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-9 w-full rounded-lg bg-[#BBE89B] px-3 text-xs font-semibold text-[#141414] transition hover:bg-[#AEDF8B]"
                >
                  Pay ${totalAmount.toFixed(2)} with {APP_PAY_CONFIG[openAppPay].name}
                </button>
              </form>
            )}
          </div>

          {/* OR Divider */}
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-[#E5E5E5]" />
            <span className="mx-3 shrink text-[11px] font-medium uppercase text-[#737373]">OR</span>
            <div className="flex-grow border-t border-[#E5E5E5]" />
          </div>

          <form onSubmit={handleCardSubmit} className="space-y-3.5">
            {/* Contact Information */}
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#1B1B1B]">Contact information</p>
              <div className="flex items-center gap-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2">
                <span className="text-xs font-medium text-[#737373]">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-xs font-medium text-[#1B1B1B] outline-none"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#1B1B1B]">Payment method</p>
              <div className="space-y-3 rounded-xl border border-[#E5E5E5] p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1B1B1B]">
                  <CreditCard size={15} />
                  <span>Card</span>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                    Card information
                  </label>
                  <div className="overflow-hidden rounded-lg border border-[#E5E5E5]">
                    <div className="flex items-center border-b border-[#E5E5E5] px-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="1234 1234 1234 1234"
                        className="h-9 w-full bg-transparent text-xs text-[#1B1B1B] outline-none placeholder:text-[#A3A3A3]"
                      />
                      <span className="ml-2 flex shrink-0 items-center gap-1 text-[9px] font-bold text-[#525252]">
                        <span className="rounded border border-[#E5E5E5] px-1 py-0.5">VISA</span>
                        <span className="rounded border border-[#E5E5E5] px-1 py-0.5">MC</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2">
                      <input
                        type="text"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM / YY"
                        className="h-9 border-r border-[#E5E5E5] bg-transparent px-3 text-xs text-[#1B1B1B] outline-none placeholder:text-[#A3A3A3]"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        placeholder="CVC"
                        className="h-9 bg-transparent px-3 text-xs text-[#1B1B1B] outline-none placeholder:text-[#A3A3A3]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-card-name"
                    className="mb-1 block text-[11px] font-medium text-[#525252]"
                  >
                    Cardholder name
                  </label>
                  <input
                    id="checkout-card-name"
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Full name on card"
                    className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-transparent px-3 text-xs text-[#1B1B1B] outline-none placeholder:text-[#A3A3A3]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                    Billing address
                  </label>
                  <div className="overflow-hidden rounded-lg border border-[#E5E5E5]">
                    <select
                      aria-label="Billing country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="h-9 w-full border-b border-[#E5E5E5] bg-white px-3 text-xs text-[#1B1B1B] outline-none"
                    >
                      <option value="India">India</option>
                      <option value="United States">United States</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Canada">Canada</option>
                      <option value="Australia">Australia</option>
                    </select>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Address"
                      className="h-9 w-full bg-transparent px-3 text-xs text-[#1B1B1B] outline-none placeholder:text-[#A3A3A3]"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-[#525252]">
                  <input
                    type="checkbox"
                    checked={isBusiness}
                    onChange={(e) => setIsBusiness(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#D4D4D4] accent-[#141414]"
                  />
                  <span>I&apos;m purchasing as a business</span>
                </label>
              </div>
            </div>

            <p className="text-center text-[11px] leading-relaxed text-[#737373]">
              By subscribing, you authorize Social Sphere to charge you according to the terms until
              you cancel.
            </p>

            {/* Light green Subscribe button matching Pic 2 */}
            <button
              type="submit"
              className="min-h-11 w-full rounded-lg bg-[#BBE89B] px-4 text-sm font-semibold text-[#141414] transition hover:bg-[#AEDF8B]"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
