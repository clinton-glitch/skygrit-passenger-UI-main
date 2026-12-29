import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import EmptyPage from "../components/Atoms/EmptyPage";
import ErrorNote from "../components/Atoms/ErrorNote";
import LoadingState from "../components/Atoms/LoadingState";
import StatusBadge from "../components/Atoms/StatusBadge";
import StatusBanner from "../components/Atoms/StatusBanner";
import FileDrop from "../components/FileDrop";
import CompensationOptionCard from "../components/CompensationOption";
import RadioSelectCard from "../components/RadioSelectCard";
import { api, getDraft, newDraft } from "../lib/api";
import type { ConfirmState, Draft } from "../lib/api";
import { compensationOptions, withBonus } from "../lib/choices";
import { getSession } from "../lib/http";
import { useLoad } from "../lib/useLoad";
import { DISRUPTION, OPTION, REFUND_TIME, day, money, plain } from "../lib/words";
import type { Category, DisruptionType, Options, Terms } from "../types/api";

const box = "rounded-xl border border-slate-200 bg-white p-5 sm:p-6";
const input = "focus-ring mt-1.5 h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-slate-900";
const PAYOUT = { original: "ORIGINAL", bank: "BANK", voucher: "VOUCHER", miles: "MILES" } as const;
const THIRD_PARTY = "Paid by a third party. ";
const CLAIM: [string, DisruptionType][] = [["My flight was cancelled", "CANCELLATION"], ["My flight was delayed", "DELAY"], ["The airline changed my flight time", "SCHEDULE_CHANGE"], ["I was denied boarding", "DENIED_BOARDING"], ["I missed my connection", "MISSED_CONNECTION"]];

export default function RequestOptionPage({ category }: { category: Category }) {
  const { data, error, reload } = useLoad(api.getOptions);
  const words = OPTION[category];
  if (!data) return <PageContainer><LoadingState label="Loading your booking..." error={error} onRetry={reload} /></PageContainer>;
  const offered = data.options.some((o) => o.category === category);
  if (!data.passengers.some((p) => p.selectable)) return <EmptyPage title="You already have a request" text="Everyone on this booking is already in a request for this flight. You can follow it from your dashboard." />;
  if (!offered) return <EmptyPage title={`${words.title} isn't available`} text="The airline doesn't offer this for your ticket or this disruption. Please choose another option or contact the airline." link="See your options" />;
  return <Form category={category} first={data} />;
}

interface Found { ok: boolean; title: string; message: string; terms?: Terms }

/* Asks the airline's system again each time, so the answer is never out of date. */
async function checkReason(category: Category, reason: string): Promise<Found> {
  const now = await api.getOptions();
  const option = now.options.find((o) => o.category === category);
  if (category === "REFUND") {
    const terms = option?.terms.find((t) => t.reason === reason);
    return terms ? { ok: true, title: "You can get a refund for this reason", message: terms.basis ?? "The amount is shown below.", terms } : { ok: false, title: "Not eligible for this reason", message: "Your ticket's rules don't give a refund for this reason. Try another reason if a different one applies." };
  }
  const type = CLAIM.find(([text]) => text === reason)?.[1];
  if (type !== now.flight.disruptionType) return { ok: false, title: "Not eligible for this reason", message: `This doesn't match the airline's records for flight ${now.flight.flightNumber}, which say: ${DISRUPTION[now.flight.disruptionType].toLowerCase()}.` };
  const terms = option?.terms[0];
  return terms ? { ok: true, title: "You are eligible for compensation", message: terms.basis ?? "The amount is shown below.", terms } : { ok: false, title: "Not eligible for compensation", message: "The airline's rules don't give compensation for this disruption. You can still choose another option." };
}

function Form({ category, first }: { category: Category; first: Options }) {
  const navigate = useNavigate();
  const words = OPTION[category];
  const saved = getDraft(category); // coming back from the code page keeps what was filled in
  const paid = category === "REFUND" || category === "COMPENSATION";
  const option = first.options.find((o) => o.category === category)!;
  const reasons = category === "REFUND" ? option.terms.flatMap((t) => t.reason ?? []) : CLAIM.map(([text]) => text);
  const people = first.passengers;
  const free = people.filter((p) => p.selectable).map((p) => p.ticketNumber);

  const [f, setF] = useState<Draft>(() => saved
    ? { ...saved, tickets: saved.tickets.filter((t) => free.includes(t)), reason: "" }
    : newDraft(category, free));
  const set = (patch: Partial<Draft>) => setF((now) => ({ ...now, ...patch }));
  const [found, setFound] = useState<Found | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const turn = useRef(0);

  /* The amount and the rest of the form stay hidden until the reason has been checked. */
  async function chooseReason(reason: string) {
    const mine = ++turn.current; // ignore a slow answer for a reason that has since changed
    set({ reason }); setFound(null); setCheckFailed(""); setFailed(""); setChecking(true);
    try { const r = await checkReason(category, reason); if (mine === turn.current) setFound(r); }
    catch (e) { if (mine === turn.current) setCheckFailed((e as Error).message); }
    if (mine === turn.current) setChecking(false);
  }

  const terms = found?.terms;
  const shares = (terms?.passengers ?? []).filter((s) => f.tickets.includes(s.ticketNumber));
  const amount = !terms || terms.amountMinor == null ? null : terms.passengers ? shares.reduce((sum, s) => sum + (s.covered ? s.amountMinor ?? 0 : 0), 0) : terms.amountMinor;
  const ready = !paid || !!found?.ok;
  const longest = 500 - (paid ? 70 : 0) - (f.thirdParty ? THIRD_PARTY.length : 0) - (category === "COMPENSATION" ? f.reason.length + 10 : 0);
  const flight = first.flight;
  const currency = terms?.currency;
  const text = (n: number | null) => (n === null ? "Set after review" : money(n, currency));
  const chosen = f.pay === "voucher" && amount !== null ? withBonus(amount) : amount;
  /* How the passenger wants to be paid. The API has no field for this, so it goes in the note to the airline. */
  const payAs = f.pay === "voucher" ? `Skygrit Travel Voucher${chosen === null ? "" : ` worth ${text(chosen)}`}` : f.pay === "miles" ? "40,000 SkyMiles" : f.pay === "bank" ? "Bank account" : "Original payment method";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const note = f.note.trim();
    if (!f.tickets.length) return setFailed("Choose at least one passenger.");
    if (note.length > longest) return setFailed(`Your message is too long. Please keep it under ${longest} characters.`);
    if (paid && f.thirdParty && !f.proof.length) return setFailed("Please add the acknowledgement letter or proof of payment.");
    if (f.pay === "bank" && !/^\d{10}$/.test(f.bank.accountNumber.trim())) return setFailed("The account number must be 10 digits.");
    if (f.pay === "bank" && (!f.bank.accountName.trim() || !f.bank.bankCode.trim())) return setFailed("Please fill in the account name and bank code.");
    setBusy(true); setFailed("");
    try {
      const draft: Draft = { ...f, note, bank: { accountNumber: f.bank.accountNumber.trim(), accountName: f.bank.accountName.trim(), bankCode: f.bank.bankCode.trim() } };
      const fullNote = `${category === "COMPENSATION" ? `Reason: ${f.reason}. ` : ""}${paid ? `Pay as: ${payAs}. ` : ""}${f.thirdParty ? THIRD_PARTY : ""}${note}`.trim();
      const quote = await api.quote(draft, { category, flightNumber: flight.flightNumber, tickets: f.tickets, ...(category === "REFUND" ? { reason: f.reason } : {}), ...(paid ? { payoutMethod: PAYOUT[f.pay] } : {}), ...(fullNote ? { note: fullNote } : {}) });
      const next: ConfirmState = { quote, flightNumber: flight.flightNumber, reason: paid ? f.reason : "", count: f.tickets.length, extra: paid ? [["Paid as", payAs], ...(category === "REFUND" ? [["Estimated processing time", REFUND_TIME] as [string, string]] : [])] : [] };
      navigate("/confirm", { state: next });
    } catch (err) {
      setFailed((err as Error).message);
      setBusy(false);
    }
  }

  const radio = (name: string, on: boolean, pick: () => void, title: string, text: string) => (
    <label className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm ${on ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700" : "border-slate-200 hover:bg-slate-50"}`}>
      <input type="radio" name={name} checked={on} onChange={pick} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700" />
      <span><span className="font-semibold text-slate-900">{title}</span><span className="mt-1 block text-slate-500">{text}</span></span>
    </label>);

  return (
    <PageContainer>
      <form onSubmit={submit} noValidate className="space-y-4">
        <BackLink />
        <div><h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{words.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">{words.text}</p></div>

        <div className={`grid gap-6 ${ready && paid ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
          <div className="min-w-0 space-y-6">
            <section className={box}>
              <h2 className="text-base font-bold">Disrupted Flight Information</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-3">
                {[["Flight", `${flight.flightNumber} (${flight.departureAirport} - ${flight.arrivalAirport})`], ["Date", day(flight.scheduledDeparture)]].map(([k, v]) => <div key={k}><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{k}</dt><dd className="mt-1 font-semibold text-slate-800">{v}</dd></div>)}
                <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Status</dt><dd className="mt-1"><StatusBadge label={DISRUPTION[flight.disruptionType]} tone="red" /></dd></div>
              </dl>
            </section>

            {people.length > 1 && <fieldset className={box}>
              <legend className="contents"><span className="text-base font-bold">Who is this for?</span></legend>
              <div className="mt-4 space-y-3">{people.map((p) => (
                <label key={p.ticketNumber} className={`flex items-center gap-3 rounded-xl border p-4 ${p.selectable ? "cursor-pointer hover:bg-slate-50" : "bg-slate-50 text-slate-500"} ${f.tickets.includes(p.ticketNumber) ? "border-brand-600 bg-brand-50/60" : "border-slate-200"}`}>
                  <input type="checkbox" disabled={!p.selectable || busy} checked={f.tickets.includes(p.ticketNumber)} onChange={() => set({ tickets: f.tickets.includes(p.ticketNumber) ? f.tickets.filter((t) => t !== p.ticketNumber) : [...f.tickets, p.ticketNumber] })} className="h-5 w-5 shrink-0 accent-brand-700" />
                  <span><span className="font-semibold">{p.firstName} {p.lastName}{p.you && " (you)"}</span><span className="block text-sm text-slate-500">{p.selectable ? plain(p.passengerType) : `Already in request ${p.existingRequest?.reference ?? ""}`}</span></span>
                </label>))}</div>
            </fieldset>}

            {paid && <section className={box}>
              <h2 className="text-base font-bold"><label htmlFor="reason">{category === "REFUND" ? "Reason for Refund" : "Reason for Claim"}</label></h2>
              <p id="reason-hint" className="mt-1 text-sm text-slate-500">{category === "REFUND" ? "Choose a reason to see your refund amount." : "Choose a reason to check if you are eligible."}</p>
              <select id="reason" aria-describedby="reason-hint" value={f.reason} disabled={busy} onChange={(e) => chooseReason(e.target.value)} className="focus-ring mt-4 h-12 w-full rounded-lg border border-slate-300 bg-white px-4 font-medium"><option value="" disabled>Select a reason</option>{reasons.map((r) => <option key={r}>{r}</option>)}</select>
              <div role="status">
                {checking && <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Checking what you can get...</p>}
                {found && <div className="mt-4"><StatusBanner tone={found.ok ? "info" : "warning"} title={found.title} message={found.message} /></div>}
              </div>
              {checkFailed && <div className="mt-4 flex flex-wrap items-center gap-3"><ErrorNote>{checkFailed}</ErrorNote><button type="button" onClick={() => chooseReason(f.reason)} className="focus-ring rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Try again</button></div>}
            </section>}

            {ready && <>
              {shares.length > 0 && <section className={box}>
                <h2 className="text-base font-bold">What Each Passenger Gets</h2>
                <ul className="mt-3 divide-y divide-slate-100 text-sm">{shares.map((s) => <li key={s.ticketNumber} className="flex items-start justify-between gap-6 py-3"><span className="min-w-0"><span className="font-medium">{s.firstName} {s.lastName}</span>{(s.covered ? s.basis : s.note) && <span className="mt-0.5 block text-slate-500">{s.covered ? s.basis : s.note}</span>}</span><span className="shrink-0 font-semibold tabular-nums">{s.covered && s.amountMinor != null ? money(s.amountMinor, terms?.currency) : "Not covered"}</span></li>)}</ul>
              </section>}
              {option.conditions.length > 0 && <section className={box}><h2 className="text-base font-bold">Conditions</h2><p className="mt-1 text-sm text-slate-500">The airline will check these during the review.</p><ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{option.conditions.map((c) => <li key={c}>{c}</li>)}</ul></section>}

              {paid && <section className={box}>
                <h2 className="text-base font-bold">{category === "REFUND" ? "Refund Options" : "Compensation Preference"}</h2>
                {category === "REFUND" && <p className="mt-1 text-sm text-slate-500">Estimated processing time: {REFUND_TIME}</p>}
                {category === "REFUND" ? <div className="mt-4 space-y-4">
                  <RadioSelectCard selected={f.pay === "original"} onSelect={() => set({ pay: "original" })} title="Original Payment Method" description="Receive your refund the way you paid." valueLabel={text(amount)} />
                  <RadioSelectCard selected={f.pay === "voucher"} onSelect={() => set({ pay: "voucher" })} title="Skygrit Travel Voucher" description="Receive travel credit by email. Valid for 12 months for any future flight booking." valueLabel={text(amount === null ? null : withBonus(amount))} badge="+10% Bonus" />
                  <RadioSelectCard selected={f.pay === "bank"} onSelect={() => set({ pay: "bank" })} title="Bank Account" description="Give the account you'd like to be paid into." valueLabel={text(amount)} />
                </div> : <div className="mt-4 grid gap-4 sm:grid-cols-2">{compensationOptions(amount, currency).map((o) => <CompensationOptionCard key={o.id} option={o} selected={f.pay === o.id} onSelect={() => set({ pay: o.id })} />)}</div>}
                {f.pay === "bank" && <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">Account Number *<input inputMode="numeric" autoComplete="off" maxLength={10} aria-describedby="account-hint" value={f.bank.accountNumber} onChange={(e) => set({ bank: { ...f.bank, accountNumber: e.target.value.replace(/\D/g, "") } })} className={input} /><span id="account-hint" className="mt-1 block text-xs font-normal text-slate-500">10 digits</span></label>
                  <label className="text-sm font-medium">Bank Code *<input autoComplete="off" maxLength={20} value={f.bank.bankCode} onChange={(e) => set({ bank: { ...f.bank, bankCode: e.target.value } })} className={input} /></label>
                  <label className="text-sm font-medium sm:col-span-2">Account Name *<input autoComplete="off" maxLength={120} value={f.bank.accountName} onChange={(e) => set({ bank: { ...f.bank, accountName: e.target.value } })} className={input} /></label>
                </div>}
              </section>}

              <section className={`${box} space-y-7`}>
                <h2 className="text-base font-bold">Additional Information</h2>
                {category === "REFUND" && <fieldset><legend className="text-sm font-semibold">Who made the original payment?</legend>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">{radio("payer", !f.thirdParty, () => set({ thirdParty: false }), "Paid by Passenger", "I personally made the booking payment.")}{radio("payer", f.thirdParty, () => set({ thirdParty: true }), "Paid by Third Party", "A travel agent, employer, or other party paid on my behalf.")}</div></fieldset>}
                {category === "REFUND" && f.thirdParty && <div><p className="text-sm font-semibold">Acknowledgement Letter / Proof of Payment *</p><p className="mt-1 mb-3 text-sm text-amber-800">Please upload a signed letter or proof of payment authorising this refund request.</p><FileDrop label="Acknowledgement letter or proof of payment" hint="PDF, JPG or PNG, up to 5 MB" files={f.proof} onChange={(proof) => set({ proof })} /></div>}
                <div><label htmlFor="note" className="text-sm font-semibold">{words.note}</label><p id="note-hint" className="mt-1 text-sm text-slate-500">{words.noteHint}</p>
                  <textarea id="note" aria-describedby="note-hint" rows={4} maxLength={longest} value={f.note} onChange={(e) => set({ note: e.target.value })} className="focus-ring mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3" />
                  {longest - f.note.length < 100 && <p className="text-right text-xs text-slate-500">{longest - f.note.length} characters left</p>}</div>
                <div><p className="mb-2 text-sm font-semibold">Supporting Documents (optional)</p><FileDrop multiple label="Supporting documents" hint="Boarding passes, receipts or letters. PDF, JPG or PNG, up to 5 MB each and 9 in total" files={f.documents} onChange={(d) => set({ documents: d.slice(0, 9) })} /></div>
              </section>

              <ErrorNote>{failed}</ErrorNote>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <p className="mr-auto text-sm text-slate-500">Next, we'll email a code to {getSession()?.profile.email ?? "the address on your booking"}.</p>
                <button type="button" onClick={() => navigate("/dashboard")} className="focus-ring h-12 rounded-lg border border-slate-200 bg-white px-6 font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={busy} className="focus-ring h-12 rounded-lg bg-brand-700 px-6 font-semibold text-white hover:bg-brand-800 disabled:opacity-60">{busy ? "Sending your code..." : "Continue"}</button>
              </div>
            </>}
          </div>

          {ready && paid && <aside className={`${box} lg:sticky lg:top-24 lg:self-start`}>
            <h2 className="text-base font-bold">Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">{[["Flight", flight.flightNumber], ["Reason", f.reason], ["Passengers", String(f.tickets.length)]].map(([k, v]) => <div key={k} className="flex justify-between gap-6"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
            <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-100 pt-4"><p className="text-sm font-bold">{category === "REFUND" ? "Total Refund" : "Total"}</p><p className="text-lg font-bold text-brand-700">{f.pay === "miles" ? "40,000 miles" : text(chosen)}</p></div>
          </aside>}
        </div>
      </form>
    </PageContainer>
  );
}
