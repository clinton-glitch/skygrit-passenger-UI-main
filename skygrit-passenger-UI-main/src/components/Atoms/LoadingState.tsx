import { useEffect, useState } from "react";
import { CircleAlert, Loader2 } from "lucide-react";

interface LoadingStateProps { label?: string; error?: string; onRetry?: () => void }

export default function LoadingState({ label = "Loading...", error, onRetry }: LoadingStateProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, []);
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 py-24 text-center text-slate-700">
        <CircleAlert className="h-6 w-6 text-red-600" aria-hidden="true" />
        <p className="text-sm font-medium">{error}</p>
        {onRetry && <button type="button" onClick={onRetry} className="focus-ring rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">Try again</button>}
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-24 text-center text-slate-500">
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
      {slow && <p className="max-w-sm text-sm">This is taking longer than usual. Please keep this page open. It can take a few minutes.</p>}
    </div>
  );
}
