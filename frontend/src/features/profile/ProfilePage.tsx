import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { updateProfile } from '@/api/me';
import { Button, Card, CardTitle, Input, PageHeader } from '@/components';
import { useAuth } from '@/lib/auth';
import { useAppStore } from '@/store/useAppStore';
import type { User } from '@/types';

export function ProfilePage() {
  const { user } = useAuth();
  return user && <Profile user={user} />;
}

function Profile({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const { logout } = useAuth();
  const notify = useAppStore((s) => s.notify);
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (saved) => {
      queryClient.setQueryData(['me', user.id], saved);
      setName(saved.name);
      notify('Your profile was saved.');
    },
  });

  const nameError = name.trim() ? undefined : 'Enter your name.';
  const unchanged = name.trim() === user.name;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameError && !unchanged) save.mutate({ name });
  };

  const details = [
    { label: 'Email', value: user.email },
    { label: 'Role', value: user.role === 'admin' ? 'Admin' : 'Student' },
    { label: 'Joined', value: new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: 'long' }) },
  ];

  return (
    <>
      <PageHeader title="Profile">
        <Button onClick={() => void logout()}>Log out</Button>
      </PageHeader>
      <Card className="max-w-[684px] p-6">
        <CardTitle>Your details</CardTitle>
        <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-5">
          {save.error && <p role="alert" className="rounded bg-danger-soft px-3 py-2.5">{save.error.message}</p>}
          <Input label="Full name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={nameError} />
          <dl className="space-y-3">
            {details.map((d) => (
              <div key={d.label} className="flex border-t border-line pt-3">
                <dt className="w-[120px] shrink-0 text-muted">{d.label}</dt>
                <dd className="min-w-0 break-words">{d.value}</dd>
              </div>
            ))}
          </dl>
          <Button type="submit" variant="primary" disabled={save.isPending || unchanged || nameError !== undefined}>
            {save.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </Card>
    </>
  );
}
