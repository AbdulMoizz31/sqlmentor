import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, TextLink } from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const register = useAppStore((s) => s.register);
  const navigate = useNavigate();

  const handleSubmit = () => {
    register(name.trim(), email);
    navigate('/');
  };

  return (
    <AuthLayout title="Create your account" onSubmit={handleSubmit} footer={<TextLink to="/login">I already have an account</TextLink>}>
      <Input label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
      <Input label="University email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button type="submit" variant="primary" className="w-full">Create account</Button>
    </AuthLayout>
  );
}
