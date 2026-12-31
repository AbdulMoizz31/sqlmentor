import { useState } from 'react';
import { Button, Input, TextLink } from '@/components';
import { supabase } from '@/lib/supabase';
import { AuthLayout } from './AuthLayout';
import { authMessage, emailError, MIN_PASSWORD } from './validate';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const errors = {
    name: name.trim() ? undefined : 'Enter your name.',
    email: emailError(email),
    password: password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined,
  };

  const handleSubmit = async () => {
    setChecked(true);
    setFailure(null);
    if (errors.name || errors.email || errors.password) return;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() } } });
    if (error) setFailure(authMessage(error));
    else if (!data.session) setFailure('Check your email and follow the link, then log in.');
    if (error || !data.session) setBusy(false);
  };

  return (
    <AuthLayout title="Create your account" error={failure} onSubmit={() => void handleSubmit()} footer={<TextLink to="/login">I already have an account</TextLink>}>
      <Input label="Full name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={checked ? errors.name : undefined} />
      <Input label="University email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={checked ? errors.email : undefined} />
      <Input label="Password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={checked ? errors.password : undefined} />
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</Button>
    </AuthLayout>
  );
}
