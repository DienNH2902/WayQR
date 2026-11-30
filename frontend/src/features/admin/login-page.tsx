'use client';

import { Info, LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type SyntheticEvent } from 'react';
import { Logo } from '@/components/common/logo';
import { Button } from '@/components/ui/button';
import { Card, Input } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { useI18n } from '@/i18n/i18n-provider';
import { useAuth } from '@/providers/auth-provider';

export function LoginPage() {
  const { m } = useI18n();
  const { login, session, mode } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) router.replace(ROUTES.admin.root);
  }, [session, router]);

  const submit = async (e: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await login(email, password);
    setBusy(false);
    if (!result.ok) setError(result.error === 'invalid-credentials' ? m.admin.loginError : m.admin.networkError);
  };

  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Logo className="mb-6" />
        <h1 className="mb-1 text-2xl font-extrabold">{m.admin.loginTitle}</h1>
        <p className="mb-6 text-muted">{m.admin.title}</p>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            void submit(e);
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            {m.admin.email}
            <Input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            {m.admin.password}
            <Input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
            />
          </label>
          {error && (
            <p className="rounded-2xl bg-danger-soft p-3 font-semibold text-danger" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy} icon={<LogIn className="size-5" aria-hidden="true" />}>
            {m.admin.loginButton}
          </Button>
          {mode === 'mock' && (
            <p className="flex gap-2 rounded-2xl bg-brand-soft p-3 text-sm text-brand">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {m.admin.mockHint}
            </p>
          )}
        </form>
      </Card>
    </div>
  );
}
