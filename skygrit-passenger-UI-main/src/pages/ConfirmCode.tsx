import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import EmptyPage from "../components/Atoms/EmptyPage";
import ErrorNote from "../components/Atoms/ErrorNote";
import { api } from "../lib/api";
import type { ConfirmState } from "../types/dashboardTypes";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/* The last step of every request: the passenger types the 6-digit code we emailed them. */
export default function ConfirmCodePage() {
  const state = useLocation().state as ConfirmState | null;
  if (!state?.ticket) return <EmptyPage title="Nothing to confirm" text="Choose what you'd like to do first. We'll email you a code when you're ready to confirm it." to="/dashboard" link="See your options" />;
  return <CodeForm {...state} />;
}

function CodeForm({ ticket: first, heading, summary, button, back }: ConfirmState) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [ticket, setTicket] = useState(first);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "confirm" | "resend">("");
  const [failed, setFailed] = useState("");
  const [news, setNews] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const wait = Math.max(0, Math.ceil((ticket.resendAt - now) / 1000));
  const left = Math.max(0, Math.ceil((ticket.expiresAt - now) / 1000));

  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) { setFailed("Enter all 6 digits of the code."); input.current?.focus(); return; }
    setBusy("confirm"); setFailed(""); setNews("");
    try {
      const next = await api.confirmCode(ticket.id, code);
      navigate(next.to, { state: next.state, replace: true });
    } catch (err) {
      setFailed((err as Error).message);
      setBusy("");
      input.current?.focus(); input.current?.select();
    }
  }

  async function resend() {
    setBusy("resend"); setFailed(""); setNews("");
    try {
      setTicket(await api.resendCode(ticket.id));
      setNow(Date.now());
      setCode("");
      setNews("We sent a new code. The old one no longer works.");
      input.current?.focus();
    } catch (err) { setFailed((err as Error).message); }
    setBusy("");
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-lg">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700"><MailCheck className="h-7 w-7" aria-hidden="true" /></span>
          <h1 className="mt-5 text-2xl font-bold text-slate-900 sm:text-3xl">{heading}</h1>
          <p className="mt-2 text-base text-slate-500">We emailed a 6-digit code to <strong className="font-semibold break-words text-slate-800">{ticket.sentTo}</strong>. Enter it below to confirm it's you.</p>

          <dl className="mt-6 space-y-3 rounded-lg bg-slate-50 p-5 text-sm">
            {summary.map(([label, value]) => <div key={label} className="flex justify-between gap-6"><dt className="text-slate-500">{label}</dt><dd className="min-w-0 text-right font-semibold break-words text-slate-800">{value}</dd></div>)}
          </dl>

          <form onSubmit={confirm} noValidate className="mt-6">
            <label htmlFor="code" className="block font-semibold text-slate-900">6-digit code</label>
            <input
              ref={input} id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code}
              aria-describedby="code-hint" aria-invalid={!!failed}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-2 h-16 w-full rounded-lg border border-slate-300 bg-white px-4 text-center text-3xl font-semibold tracking-[0.4em] text-slate-900 tabular-nums outline-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
            />
            <p id="code-hint" className="mt-2 text-sm text-slate-500">{left ? <>The code works for another <span className="tabular-nums">{clock(left)}</span>.</> : "This code has expired. Send a new one to continue."}</p>
            <div className="mt-4 space-y-3 empty:hidden">
              <ErrorNote>{failed}</ErrorNote>
              {news && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{news}</p>}
            </div>
            <button type="submit" disabled={!!busy || !left} className="focus-ring mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60">
              {busy === "confirm" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{busy === "confirm" ? "Checking the code..." : button}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-500">
            <p>No email? Check your spam folder, or send a new code.</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
              <button type="button" onClick={resend} disabled={!!busy || wait > 0} className="focus-ring min-h-11 font-semibold text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-500 disabled:no-underline">{busy === "resend" ? "Sending..." : wait ? `Send a new code in ${clock(wait)}` : "Send a new code"}</button>
              <Link to={back.to} state={back.state} className="focus-ring inline-flex min-h-11 items-center font-semibold text-slate-700 hover:underline">Go back and change</Link>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
