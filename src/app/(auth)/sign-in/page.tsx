'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { apiData, ApiError } from '@/lib/api';
import { usePlatformAuth, type PlatformProfile } from '@/lib/auth';
import { Alert, Button, Card, Field, Input } from '@/components/ui';

interface Challenge {
  challengeToken: string;
  email: string;
  expiresInMinutes: number;
  resendAvailableInSeconds: number;
  remainingResends: number;
  devCode?: string;
}

interface Session {
  accessToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
  profile: PlatformProfile;
}

export default function SignInPage() {
  const router = useRouter();
  const { completeSignIn } = usePlatformAuth();
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await apiData<Challenge>('/admin/auth/sign-in', {
        method: 'POST',
        anonymous: true,
        body: JSON.stringify({ email, password }),
      });
      setChallenge(next);
      setStep('otp');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      const session = await apiData<Session>('/admin/auth/verify-otp', {
        method: 'POST',
        anonymous: true,
        body: JSON.stringify({ challengeToken: challenge.challengeToken, code }),
      });
      completeSignIn(session.accessToken, session.profile);
      router.replace('/dashboard');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'The code could not be verified.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      const next = await apiData<Challenge>('/admin/auth/resend-otp', {
        method: 'POST',
        anonymous: true,
        body: JSON.stringify({ challengeToken: challenge.challengeToken }),
      });
      setChallenge({ ...challenge, ...next });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'The code could not be resent.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3 text-white">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-600">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-white/70">Pharmacy Stock Intelligence</p>
            <h1 className="text-xl font-semibold">Platform console</h1>
          </div>
        </div>

        <Card className="p-6">
          {step === 'credentials' ? (
            <form onSubmit={submitCredentials} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">Administrator sign in</h2>
                <p className="mt-1 text-sm text-slate">
                  Use your platform administrator account. A six-digit code is sent to your email.
                </p>
              </div>
              {error ? <Alert tone="danger">{error}</Alert> : null}
              <Field label="Email address">
                <Input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </Field>
              <Field label="Password">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </Field>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                Continue
              </Button>
            </form>
          ) : (
            <form onSubmit={submitCode} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">Enter your email code</h2>
                <p className="mt-1 text-sm text-slate">
                  We sent a code to <span className="font-medium text-ink">{challenge?.email}</span>.
                  It expires in {challenge?.expiresInMinutes} minutes.
                </p>
              </div>
              {error ? <Alert tone="danger">{error}</Alert> : null}
              {challenge?.devCode ? (
                <Alert tone="info" title="Development code">
                  Email delivery is in log mode. Use code <strong>{challenge.devCode}</strong>.
                </Alert>
              ) : null}
              <Field label="Six-digit code">
                <Input
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                  className="text-center text-xl tracking-[0.4em]"
                  autoFocus
                  required
                />
              </Field>
              <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Verify and sign in
              </Button>
              <div className="flex items-center justify-between text-xs text-slate">
                <button
                  type="button"
                  className="font-medium text-primary-700 hover:underline"
                  onClick={() => {
                    setStep('credentials');
                    setChallenge(null);
                    setCode('');
                    setError(null);
                  }}
                >
                  Use another account
                </button>
                <button
                  type="button"
                  className="font-medium text-primary-700 hover:underline disabled:opacity-50"
                  onClick={resend}
                  disabled={busy}
                >
                  <Mail className="mr-1 inline h-3 w-3" />
                  Resend code
                </button>
              </div>
            </form>
          )}
        </Card>
        <p className="mt-4 text-center text-xs text-white/50">
          Access is limited to invited platform administrators.
        </p>
      </div>
    </main>
  );
}
