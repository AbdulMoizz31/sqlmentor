import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Input } from './Field';
import { ErrorMessage } from './Status';

interface NameDialogProps {
  title: string;
  label: string;
  initial?: string;
  validate: (name: string) => string | undefined;
  /** Close the dialog here once the name is saved. */
  onSave: (name: string) => Promise<void>;
  onClose: () => void;
}

export function NameDialog({ title, label, initial = '', validate, onSave, onClose }: NameDialogProps) {
  const [name, setName] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const save = useMutation({ mutationFn: () => onSave(name.trim()) });
  const problem = validate(name);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!problem) save.mutate();
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="mt-4">
        <Input autoFocus label={label} value={name} onChange={(e) => setName(e.target.value)} error={submitted || name !== initial ? problem : undefined} />
        {save.error && <ErrorMessage error={save.error} className="mt-4" />}
        <div className="mt-6 flex justify-end gap-3">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save name'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
