import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import EmptyPage from "../components/Atoms/EmptyPage";
import ErrorNote from "../components/Atoms/ErrorNote";
import StatusBanner from "../components/Atoms/StatusBanner";
import { api, getDraft } from "../lib/api";
import type { ApiError } from "../lib/http";
import { OPTION, money } from "../lib/words";
import type { Quote } from "../types/api";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

interface ConfirmState { quote: Quote; flightNumber: string; reason: string; count: number }

/* The last step of every request: the passenger types the 6-digit code we emailed them. */
export default function ConfirmCodePage() {
  const state = useLocation().state as ConfirmState | null;
  if (!state?.quote) return <EmptyPage title="Nothing to confirm" text="Choose what you'd like to do first. We'll email you a code when you're ready to confirm it." to="/dashboard" link="See your options" />;
  /* A refresh clears what was filled in, such as bank details and files, so the request has to be sent again. */
  if (!getDraft(state.quote.category)) return <EmptyPage title="This request wasn't sent" text="The page was refreshed or the code was already used. Please fill in the request again, or check your dashboard." to={OPTION[state.quote.category].path} link="Start again" />;
  return <CodeForm {...state} />;
}

function CodeForm({ quote: first, flightNumber, reason, count }: ConfirmState) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [quote, setQuote] = useState(first);
  const [changed, setChanged] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "confirm" | "resend">("");
  const [failed, setFailed] = useState("");
  const [news, setNews] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const wait = Math.max(0, Math.ceil((Date.parse(quote.resendAvailableAt) - now) / 1000));
  const left = Math.max(0, Math.ceil((Date.parse(quote.expiresAt) - now) / 1000));

  const words = OPTION[quote.category], { terms } = quote;
  const summary: [string, string][] = [["Request", words.name], ["Flight", flightNumber], ...(reason ? [["Reason", reason] as [string, string]] : []), ["Passengers", String(count)], ...(terms?.amountMinor == null ? [] : [["Amount", money(terms.amountMinor, terms.currency)] as [string, string]])];

  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) { setFailed("Enter all 6 digits of the code."); input.current?.focus(); return; }
    setBusy("confirm"); setFailed(""); setNews("");
    try {
      const { reference, failed: files } = await api.submit(quote, code);
      navigate(`/requests/${reference}`, { state: { sent: true, files }, replace: true });
    } catch (err) {
      const problem = err as ApiError;
      /* The airline changed the terms since the quote. Nothing was sent; the same code accepts the new ones. */
      const fresh = problem.code === "93" ? await api.getQuote(quote.quoteId).catch(() => null) : null;
      if (fresh) { setQuote(fresh); setChanged(true); setBusy(""); return; }
      setFailed(problem.code === "95" ? "That code isn't right or has expired. Check the email and try again, or send a new code." : problem.message);
      setBusy("");
      input.current?.focus(); input.current?.select();
    }
  }

  async function resend() {
    setBusy("resend"); setFailed(""); setNews("");
    try {
      setQuote(await api.resendCode(quote.quoteId));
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
          <h1 className="mt-5 text-2xl font-bold text-slate-900 sm:text-3xl">Confirm your request</h1>
          <p className="mt-2 text-base text-slate-500">We emailed a 6-digit code to <strong className="font-semibold break-words text-slate-800">{quote.otpSentTo}</strong>. Enter it below to confirm it's you.</p>

          <dl className="mt-6 space-y-3 rounded-lg bg-slate-50 p-5 text-sm">
            {summary.map(([label, value]) => <div key={label} className="flex justify-between gap-6"><dt className="text-slate-500">{label}</dt><dd className="min-w-0 text-right font-semibold break-words text-slate-800">{value}</dd></div>)}
          </dl>

          {changed && <div className="mt-4"><StatusBanner tone="warning" title="The terms have changed" message={`${terms?.basis ?? "The airline updated what it offers."} Check the summary above. If you're happy with it, submit again with the same code.`} /></div>}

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
              {busy === "confirm" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{busy === "confirm" ? "Checking the code..." : changed ? "Accept and submit" : "Submit request"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-500">
            <p>No email? Check your spam folder, or send a new code.</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
              <button type="button" onClick={resend} disabled={!!busy || wait > 0} className="focus-ring min-h-11 font-semibold text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-500 disabled:no-underline">{busy === "resend" ? "Sending..." : wait ? `Send a new code in ${clock(wait)}` : "Send a new code"}</button>
              <Link to={words.path} className="focus-ring inline-flex min-h-11 items-center font-semibold text-slate-700 hover:underline">Go back and change</Link>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
