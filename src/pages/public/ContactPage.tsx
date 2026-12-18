import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { DemoBanner } from '../../components/ui/DemoBanner';
import { useToastStore } from '../../store/toastStore';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter at least 2 characters for your name.'),
  email: z.string().email('Please enter a valid email address.'),
  subject: z.string().min(3, 'Subject must be at least 3 characters.'),
  message: z.string().min(10, 'Message must be at least 10 characters.'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const [submittedData, setSubmittedData] = useState<ContactFormValues | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: 'onTouched',
  });

  const onSubmit = (values: ContactFormValues) => {
    setSubmittedData(values);
    addToast({
      title: 'Demo message recorded',
      description: 'No external email was sent in this frontend-only build.',
      variant: 'success',
    });
    reset();
  };

  return (
    <PublicLayout>
      <section className="py-14 sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold uppercase">
              <Mail size={14} className="text-[var(--accent)]" /> Contact
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Questions about SOCIAL SPHERE?
            </h1>
            <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
              Send feedback on the demo workflow, request upcoming backend integrations, or test our validated contact form.
            </p>
            <DemoBanner message="Submitting this form shows a realistic local confirmation state without sending a network request." />
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-8 lg:col-span-3">
            {submittedData ? (
              <div role="status" className="space-y-4 py-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-[#1B1B1B]">
                  <CheckCircle2 size={24} />
                </div>
                <h2 className="text-2xl font-bold">Demo Message Received</h2>
                <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                  Thank you, <span className="font-semibold text-[var(--fg-ink)]">{submittedData.name}</span>. Your demo inquiry regarding <span className="font-semibold text-[var(--fg-ink)]">&ldquo;{submittedData.subject}&rdquo;</span> was validated and captured locally. Backend email delivery will be wired in v2.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedData(null)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Send another demo message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium">
                    Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-err' : undefined}
                    {...register('name')}
                    className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
                    placeholder="Alex Rivera"
                  />
                  {errors.name && (
                    <p id="contact-name-err" className="mt-1 text-xs font-medium text-[var(--fg-ink)]">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium">
                    Email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-err' : undefined}
                    {...register('email')}
                    className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
                    placeholder="you@company.com"
                  />
                  {errors.email && (
                    <p id="contact-email-err" className="mt-1 text-xs font-medium text-[var(--fg-ink)]">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-medium">
                    Subject <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'contact-subject-err' : undefined}
                    {...register('subject')}
                    className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
                    placeholder="Partnership or integration question"
                  />
                  {errors.subject && (
                    <p id="contact-subject-err" className="mt-1 text-xs font-medium text-[var(--fg-ink)]">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium">
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-err' : undefined}
                    {...register('message')}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
                    placeholder="Tell us how we can help..."
                  />
                  {errors.message && (
                    <p id="contact-message-err" className="mt-1 text-xs font-medium text-[var(--fg-ink)]">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90"
                >
                  <Send size={16} /> Submit Demo Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
