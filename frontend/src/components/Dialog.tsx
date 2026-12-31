import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { ErrorMessage } from './Status';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Opens when it is rendered. The browser keeps the focus inside and closes it on Escape. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // "!" because the page spacing also sets margins on this element.
      className="!m-auto w-[calc(100%-3rem)] max-w-[480px] rounded-md border border-control bg-surface p-6 text-content backdrop:bg-black/60"
    >
      <h2 id={titleId} className="break-words text-lg font-semibold leading-7">{title}</h2>
      {children}
    </dialog>
  );
}

interface ConfirmDialogProps extends DialogProps {
  action: string;
  pending: boolean;
  error: Error | null;
  onConfirm: () => void;
}

/** Ask before anything that cannot be undone. */
export function ConfirmDialog({ title, action, pending, error, onConfirm, onClose, children }: ConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="mt-2">{children}</div>
      {error && <ErrorMessage error={error} className="mt-4" />}
      <div className="mt-6 flex justify-end gap-3">
        <Button autoFocus onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={pending} onClick={onConfirm}>{pending ? 'Working...' : action}</Button>
      </div>
    </Dialog>
  );
}
