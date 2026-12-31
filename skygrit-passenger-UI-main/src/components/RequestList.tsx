import { Activity } from "lucide-react";
import { Link } from "react-router-dom";
import StatusBadge, { statusToTone } from "./Atoms/StatusBadge";
import CancelRequest from "./CancelRequest";
import { hoursToCancel } from "../lib/api";
import { OPTION, STATUS, clockTime, day } from "../lib/words";
import type { RequestView } from "../types/api";

const link = "focus-ring font-semibold text-brand-700 hover:underline";

/* Every request on the booking, newest first. */
export default function RequestList({ requests, asked, onChange }: { requests: RequestView[]; asked: string[]; onChange: () => void }) {
  const cancel = (r: RequestView) => asked.includes(r.reference) ? <span className="text-sm text-slate-500">Cancellation requested</span> : hoursToCancel(r) > 0 && <CancelRequest request={r} onDone={onChange} />;
  const badge = (r: RequestView) => <StatusBadge label={STATUS[r.status]} tone={statusToTone(STATUS[r.status])} />;
  return (
    <section>
      <h2 className="flex items-center gap-3 text-xl font-semibold text-brand-700"><Activity className="h-5 w-5" aria-hidden="true" />Your Requests</h2>
      {requests.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No requests yet. Anything you submit will show up here.</div> : <>
        <div className="mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm sm:block">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50/60 text-sm uppercase text-slate-500">{["Request Type", "Reference ID", "Date Submitted", "Status", "Action"].map((h) => <th key={h} scope="col" className="px-6 py-4 font-medium">{h}</th>)}</tr></thead>
            <tbody>{requests.map((r) => (
              <tr key={r.reference} className="border-b border-slate-100 last:border-0">
                <td className="px-6 py-5 font-semibold">{OPTION[r.category].name}<p className="mt-0.5 text-xs font-normal text-slate-500">Flight {r.flightNumber}</p></td>
                <td className="px-6 py-5 font-medium text-slate-800">{r.reference}</td>
                <td className="px-6 py-5 text-slate-800">{day(r.submittedAt)}<br /><span className="text-xs text-slate-500">{clockTime(r.submittedAt)}</span></td>
                <td className="px-6 py-5">{badge(r)}</td>
                <td className="px-6 py-5"><div className="flex items-center justify-between gap-10"><Link to={`/requests/${r.reference}`} aria-label={`View ${r.reference}`} className={link}>View</Link>{cancel(r)}</div></td>
              </tr>))}</tbody>
          </table>
        </div>
        <ul className="mt-4 space-y-3 sm:hidden">{requests.map((r) => (
          <li key={r.reference} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2"><Link to={`/requests/${r.reference}`} className={link}>{OPTION[r.category].name}</Link>{badge(r)}</div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs"><div><dt className="text-slate-500">Reference ID</dt><dd className="font-medium text-slate-800">{r.reference}</dd></div><div><dt className="text-slate-500">Submitted</dt><dd className="font-medium text-slate-800">{day(r.submittedAt)}</dd></div></dl>
            <div className="mt-3 empty:hidden">{cancel(r)}</div>
          </li>))}</ul>
      </>}
    </section>
  );
}
