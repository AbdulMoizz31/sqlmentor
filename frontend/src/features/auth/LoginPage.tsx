import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, TextLink } from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { AuthLayout } from './AuthLayout';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useAppStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = () => {
    const user = login(email);
    navigate(user.role === 'admin' ? '/admin/exercises' : '/');
  };

  return (
    <AuthLayout title="Log in" onSubmit={handleSubmit} footer={<TextLink to="/register">I need an account</TextLink>}>
      <Input label="University email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button type="submit" variant="primary" className="w-full">Log in</Button>
    </AuthLayout>
  );
}
