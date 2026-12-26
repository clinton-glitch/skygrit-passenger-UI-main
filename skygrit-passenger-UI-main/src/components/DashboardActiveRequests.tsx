import { useState } from "react";
import { Activity } from "lucide-react";
import { Link } from "react-router-dom";
import type { ActiveRequest } from "../types/dashboardTypes";
import StatusBadge, { statusToTone } from "../components/Atoms/StatusBadge";

interface ActiveRequestsTableProps {
  requests: ActiveRequest[];
  onCancelRequest: (id: string) => Promise<void>;
}

const PAGES: Record<string, string> = { Refund: "/refund/status", Compensation: "/compensation/status" };
const NAMES: Record<string, string> = { Refund: "Refund Request", Compensation: "Compensation Claim" };

function CancelButton({ request, onCancel }: { request: ActiveRequest; onCancel: (id: string) => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const look = "focus-ring rounded-lg border px-3 py-1.5 text-sm font-medium disabled:opacity-60";
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className={`${look} border-red-300 text-red-700 hover:bg-red-50`}>Cancel Request</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm text-slate-700">Cancel it?</span>
      <button type="button" disabled={busy} onClick={() => { setBusy(true); onCancel(request.id).finally(() => setBusy(false)); }} className={`${look} border-red-600 bg-red-600 text-white hover:bg-red-700`}>Yes, cancel</button>
      <button type="button" onClick={() => setAsking(false)} className={`${look} border-slate-200 hover:bg-slate-50`}>Keep</button>
    </span>
  );
}

export default function ActiveRequestsTable({ requests, onCancelRequest }: ActiveRequestsTableProps) {
  const name = (r: ActiveRequest) => (
    <>
      <Link to={PAGES[r.type] ?? "/dashboard"} className="focus-ring font-semibold text-brand-700 hover:underline">{NAMES[r.type] ?? r.type}</Link>
      <p className="mt-0.5 text-xs text-slate-500">{r.subtitle}</p>
    </>
  );
  return (
    <section>
      <h2 className="flex items-center gap-3 text-xl font-semibold text-brand-700"><Activity className="h-5 w-5" aria-hidden="true" />Active Requests</h2>
      {requests.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No active requests yet. Anything you submit will show up here.</div>
      ) : (
        <>
          <div className="mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-sm uppercase text-slate-500">
                  {["Request Type", "Reference ID", "Date Submitted", "Status", "Action"].map((h) => <th key={h} scope="col" className="px-6 py-4 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-6 py-5">{name(req)}</td>
                    <td className="px-6 py-5 font-medium text-slate-800">{req.referenceId}</td>
                    <td className="px-6 py-5 text-slate-800">{req.dateSubmitted}<br /><span className="text-xs text-slate-500">{req.timeSubmitted}</span></td>
                    <td className="px-6 py-5"><StatusBadge label={req.status} tone={statusToTone(req.status)} /></td>
                    <td className="px-6 py-5">{req.cancellable ? <CancelButton request={req} onCancel={onCancelRequest} /> : <Link to={PAGES[req.type] ?? "/dashboard"} className="focus-ring font-medium text-brand-700 hover:underline">View</Link>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 space-y-3 sm:hidden">
            {requests.map((req) => (
              <div key={req.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2"><div>{name(req)}</div><StatusBadge label={req.status} tone={statusToTone(req.status)} /></div>
                <dl className="my-3 grid grid-cols-2 gap-2 text-xs"><div><dt className="text-slate-500">Reference ID</dt><dd className="font-medium text-slate-800">{req.referenceId}</dd></div><div><dt className="text-slate-500">Submitted</dt><dd className="font-medium text-slate-800">{req.dateSubmitted}</dd></div></dl>
                {req.cancellable && <CancelButton request={req} onCancel={onCancelRequest} />}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
