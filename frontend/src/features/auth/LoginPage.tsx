import { useState } from 'react';
import { Button, Input, TextLink } from '@/components';
import { supabase } from '@/lib/supabase';
import { AuthLayout } from './AuthLayout';
import { authMessage, emailError } from './validate';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const errors = { email: emailError(email), password: password ? undefined : 'Enter your password.' };

  const handleSubmit = async () => {
    setChecked(true);
    setFailure(null);
    if (errors.email || errors.password) return;
    setBusy(true);
    // RedirectIfLoggedIn moves on once the profile has loaded.
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setFailure(authMessage(error));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Log in" error={failure} onSubmit={() => void handleSubmit()} footer={<TextLink to="/register">I need an account</TextLink>}>
      <Input label="University email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={checked ? errors.email : undefined} />
      <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={checked ? errors.password : undefined} />
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</Button>
    </AuthLayout>
  );
}
