'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { apiData, ApiError } from '@/lib/api';
import { usePlatformAuth, type PlatformProfile } from '@/lib/auth';
import { Alert, Button, Card, Field, Input } from '@/components/ui';

interface Session {
  accessToken: string;
  profile: PlatformProfile;
}

export default function AcceptInvitationPage() {
  const router = useRouter();
  const { completeSignIn } = usePlatformAuth();
  const [token, setToken] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') ?? '');
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await apiData<Session>('/admin/auth/accept-invitation', {
        method: 'POST',
        anonymous: true,
        body: JSON.stringify({ token, name, password }),
      });
      completeSignIn(session.accessToken, session.profile);
      router.replace('/dashboard');
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'The invitation could not be accepted.',
      );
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
            <h1 className="text-xl font-semibold">Platform invitation</h1>
          </div>
        </div>
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink">Set up your administrator access</h2>
          <p className="mt-1 text-sm text-slate">
            Choose your name and a password. The invitation can only be used once.
          </p>
          {!token ? (
            <div className="mt-4">
              <Alert tone="warning" title="Invitation link is incomplete">
                Open the link from your invitation email again.
              </Alert>
            </div>
          ) : null}
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Field label="Your name">
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </Field>
            <Field label="Password" hint="At least 10 characters, including a number.">
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={10}
                required
              />
            </Field>
            <Button type="submit" className="w-full" disabled={busy || !token}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Accept invitation
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
