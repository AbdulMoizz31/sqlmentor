import { useAppStore } from '@/store/useAppStore';

export function Notice() {
  const { notice, clearNotice } = useAppStore();
  return (
    <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2">
      {notice && (
        <div className="flex items-center gap-4 rounded border border-control bg-raised px-4 py-3 text-[15px]">
          {notice}
          <button type="button" onClick={clearNotice} className="font-medium text-accent underline">Close</button>
        </div>
      )}
    </div>
  );
}
