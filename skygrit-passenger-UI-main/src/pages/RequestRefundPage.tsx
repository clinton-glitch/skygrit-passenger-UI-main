import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import StatusBanner from "../components/Atoms/StatusBanner";
import StatusBadge from "../components/Atoms/StatusBadge";
import LoadingState from "../components/Atoms/LoadingState";
import RadioSelectCard from "../components/RadioSelectCard";
import { api } from "../lib/api";
import { naira, refundAmountText } from "../lib/brand";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";
import FileDrop from "../components/FileDrop";
import type { PickedFile } from "../components/FileDrop";
import type { Booking, ConfirmState, CurrentUser, RefundCheck, RefundMethodId, RefundPayload } from "../types/dashboardTypes";

export default function RequestRefundPage() {
  // Coming back from the code page keeps what was already filled in.
  const saved = useLocation().state as RefundPayload | null;
  const { data, error, reload } = useLoad(async () => {
    const [booking, reasons, user, savedCheck] = await Promise.all([api.getBooking(), api.getRefundReasons(), api.getCurrentUser(), saved ? api.checkRefundReason(saved.reason) : null]);
    return { booking, reasons, user, savedCheck };
  });
  if (!data) return <PageContainer><LoadingState label="Loading your refund details..." error={error} onRetry={reload} /></PageContainer>;
  return <RefundForm {...data} saved={saved} />;
}

function RefundForm({ booking, reasons, user, saved, savedCheck }: { booking: Booking; reasons: string[]; user: CurrentUser; saved: RefundPayload | null; savedCheck: RefundCheck | null }) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState("");
  const [reason, setReason] = useState(saved?.reason ?? "");
  const [check, setCheck] = useState(savedCheck);
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState("");
  const latest = useRef(0);
  const [selectedMethod, setSelectedMethod] = useState<RefundMethodId>(saved?.method ?? "original");
  const [email, setEmail] = useState(saved?.email ?? user.email);
  const [payer, setPayer] = useState<"passenger" | "third-party">(saved?.payer ?? "passenger");
  const [proof, setProof] = useState<PickedFile[]>(saved?.proof ? [saved.proof] : []);
  const [documents, setDocuments] = useState<PickedFile[]>(saved?.documents ?? []);
  const [message, setMessage] = useState(saved?.message ?? "");

  /* The amount and the rest of the form stay hidden until the reason has been checked. */
  async function chooseReason(next: string) {
    const turn = ++latest.current; // ignore a slow answer for a reason that has since changed
    setReason(next);
    setCheck(null);
    setCheckFailed("");
    setFailed("");
    setChecking(true);
    try {
      const found = await api.checkRefundReason(next);
      if (turn === latest.current) setCheck(found);
    } catch (e) {
      if (turn === latest.current) setCheckFailed((e as Error).message);
    }
    if (turn === latest.current) setChecking(false);
  }

  async function handleSubmit() {
    if (!check || !check.methods.length) return;
    if (check.needsMessage && !message.trim()) return setFailed("Please tell us what happened in the message box.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setFailed("Please enter a valid email address.");
    if (payer === "third-party" && !proof.length) return setFailed("Please add the acknowledgement letter or proof of payment.");
    setSubmitting(true);
    setFailed("");
    try {
      const payload: RefundPayload = { method: selectedMethod, email, reason, payer, message, documents, proof: payer === "third-party" ? proof[0] : undefined };
      const ticket = await api.requestCode({ type: "refund", payload });
      const method = check.methods.find((m) => m.id === selectedMethod) ?? check.methods[0];
      const next: ConfirmState = {
        ticket, heading: "Confirm your refund request", button: "Submit refund request", back: { to: "/refund", state: payload },
        summary: [["Refund for", `Flight ${flight.flightNumber}`], ["Reason", reason], ["Paid to", method.title], ["Amount", refundAmountText(method.amount)]],
      };
      navigate("/confirm", { state: next });
    } catch (e) {
      setFailed((e as Error).message);
      setSubmitting(false);
    }
  }

  const flight = booking.originalFlight;
  const eligible = !!check && check.outcome !== "not-eligible";
  const selectedTotal = check?.methods.find((m) => m.id === selectedMethod)?.amount ?? null;

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Request Refund</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Tell us why you want a refund for flight {flight.flightNumber}. We will check it and show what you can get.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Disrupted Flight Information</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Flight</dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {flight.flightNumber} ({flight.from.code} - {flight.to.code})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Date</dt>
                  <dd className="mt-1 font-semibold text-slate-800">{flight.date}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge label="Cancelled" tone="red" />
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900"><label htmlFor="refund-reason">Reason for Refund</label></h2>
              <p id="refund-reason-hint" className="mt-1 text-sm text-slate-500">Choose a reason to see your refund amount and options.</p>
              <select
                id="refund-reason"
                aria-describedby="refund-reason-hint"
                value={reason}
                disabled={submitting}
                onChange={(e) => chooseReason(e.target.value)}
                className="focus-ring mt-4 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-800"
              >
                <option value="" disabled>Select a reason</option>
                {reasons.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <div role="status">
                {checking && (
                  <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking what you can get...
                  </p>
                )}
                {check && (
                  <div className="mt-4">
                    <StatusBanner tone={check.outcome === "full" ? "info" : "warning"} title={check.title} message={check.message} />
                  </div>
                )}
              </div>
              {checkFailed && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ErrorNote>{checkFailed}</ErrorNote>
                  <button type="button" onClick={() => chooseReason(reason)} className="focus-ring rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Try again</button>
                </div>
              )}
            </div>

            {eligible && <>
            {check.breakdown.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900">Refund Breakdown</h2>
                <table className="mt-4 w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th scope="col" className="pb-2 text-left font-medium">Charge</th>
                      <th scope="col" className="pb-2 text-right font-medium">You paid</th>
                      <th scope="col" className="pb-2 text-right font-medium">You get back</th>
                    </tr>
                  </thead>
                  <tbody>
                    {check.breakdown.map((row) => (
                      <tr key={row.label} className="border-b border-slate-100">
                        <th scope="row" className="py-2.5 text-left font-normal text-slate-700">{row.label}</th>
                        <td className="py-2.5 text-right tabular-nums text-slate-500">{row.paid === null ? "-" : naira(row.paid)}</td>
                        <td className={`py-2.5 text-right font-semibold tabular-nums ${row.amount < 0 ? "text-red-700" : "text-slate-800"}`}>{row.amount < 0 ? `-${naira(-row.amount)}` : naira(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-bold text-slate-900">
                      <th scope="row" className="pt-3 text-left">Refund amount</th>
                      <td />
                      <td className="pt-3 text-right tabular-nums">{refundAmountText(check.methods[0].amount)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            <StatusBanner
              tone="info"
              title="Refund Policy Information"
              message="You can cancel your refund request within 48 hours of submission. Once processed, you will receive a unique Tracking ID to monitor the status of your refund."
            />

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Refund Options</h2>
              <div className="mt-4 space-y-4">
                {check.methods.map((method) => (
                  <RadioSelectCard
                    key={method.id}
                    selected={selectedMethod === method.id}
                    onSelect={() => setSelectedMethod(method.id)}
                    title={method.title}
                    description={method.description}
                    valueLabel={refundAmountText(method.amount)}
                    badge={method.bonusLabel}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Tracking &amp; Updates</h2>
              <p className="mt-1 text-sm text-slate-500">
                We will send a unique Tracking ID to this email address so you can securely monitor your
                refund status.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-slate-700" htmlFor="refund-email">
                    Email Address
                  </label>
                  <input
                    id="refund-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="focus-ring mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">Additional Information</h2>
                <p className="mt-1 text-sm text-slate-500">Provide supporting details and documents to help us process your refund.</p>
              </div>
              <fieldset>
                <legend className="text-sm font-semibold text-slate-900">Who made the original payment?</legend>
                <p className="mt-1 text-sm text-slate-500">Select whether the booking was paid directly by you or through a third party.</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  {([["passenger", "Paid by Passenger", "I personally made the booking payment."], ["third-party", "Paid by Third Party", "A travel agent, employer, or other party paid on my behalf."]] as const).map(([value, title, text]) => (
                    <label key={value} className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm ${payer === value ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700" : "border-slate-200 hover:bg-slate-50"}`}>
                      <input type="radio" name="payer" checked={payer === value} onChange={() => setPayer(value)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700" />
                      <span><span className="font-semibold text-slate-900">{title}</span><span className="mt-1 block text-slate-500">{text}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {payer === "third-party" && (
                <div>
                  <p className="text-sm font-semibold text-slate-900">Acknowledgement Letter / Proof of Payment *</p>
                  <p className="mt-1 mb-3 text-sm text-amber-800">Since the payment was made by a third party, please upload a signed acknowledgement letter or proof of payment authorising this refund request.</p>
                  <FileDrop label="Acknowledgement letter or proof of payment" hint="PDF, JPG, PNG up to 5 MB each" files={proof} onChange={setProof} />
                </div>
              )}
              <div>
                <label htmlFor="refund-message" className="text-sm font-semibold text-slate-900">Message to Refund Team{check.needsMessage && " *"}</label>
                <textarea id="refund-message" rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your situation or provide any additional context that may help process your refund..." className="focus-ring mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-500" />
                <p className="text-right text-xs text-slate-500">{message.length} characters</p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-900">Supporting Documents</p>
                <FileDrop multiple label="Supporting documents" hint="Boarding passes, receipts, correspondence — PDF, JPG, PNG up to 5 MB each" files={documents} onChange={setDocuments} />
              </div>
            </div>

            <ErrorNote>{failed}</ErrorNote>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="focus-ring rounded-lg border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="focus-ring rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Sending your code..." : "Continue"}
              </button>
            </div>
            </>}
          </div>

          {eligible && <aside className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-base font-bold text-slate-900">Flight Summary</h2>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xl font-bold text-slate-900">{flight.from.code}</span>
              <span className="text-slate-300">&#9992;</span>
              <span className="text-xl font-bold text-slate-900">{flight.to.code}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm text-slate-500">
              <span>{flight.departTime}</span>
              <span>{flight.arriveTime}</span>
            </div>

            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Passenger</dt>
                <dd className="font-semibold text-slate-800">{user.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Flight</dt>
                <dd className="font-semibold text-slate-800">{flight.flightNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd className="font-semibold text-slate-800">{flight.date}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Booking Class</dt>
                <dd className="font-semibold text-slate-800">{flight.cabinClass}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <p className="text-sm font-bold text-slate-900">Total Refund</p>
              <p className="text-lg font-bold text-brand-700">{refundAmountText(selectedTotal)}</p>
            </div>
          </aside>}
        </div>
      </div>
    </PageContainer>
  );
}