import { useState } from "react";
import ErrorNote from "./Atoms/ErrorNote";
import { api } from "../lib/api";
import type { RequestView } from "../types/api";

const look = "focus-ring shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium disabled:opacity-60";

/* The API has no cancel action, so this asks the airline to cancel through the request's messages. */
export default function CancelRequest({ request, wide, onDone }: { request: RequestView; wide?: boolean; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  async function cancel() {
    setBusy(true); setFailed("");
    try { await api.cancel(request.reference); onDone(); } catch (e) { setFailed((e as Error).message); }
    setBusy(false);
  }
  if (!asking) return <button type="button" aria-label={`Cancel request ${request.reference}`} onClick={() => setAsking(true)} className={wide ? "focus-ring h-[52px] w-full rounded-lg border border-red-500 font-semibold text-red-700 hover:bg-red-50" : `${look} border-red-300 text-red-700 hover:bg-red-50`}>Cancel Request</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm text-slate-700">Cancel it?</span>
      <button type="button" disabled={busy} onClick={cancel} className={`${look} border-red-600 bg-red-600 text-white hover:bg-red-700`}>{busy ? "Cancelling..." : "Yes, cancel"}</button>
      <button type="button" disabled={busy} onClick={() => setAsking(false)} className={`${look} border-slate-200 hover:bg-slate-50`}>Keep</button>
      <ErrorNote>{failed}</ErrorNote>
    </span>
  );
}
