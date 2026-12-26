import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import StatusBanner from "../components/Atoms/StatusBanner";
import StatusBadge from "../components/Atoms/StatusBadge";
import LoadingState from "../components/Atoms/LoadingState";
import RadioSelectCard from "../components/RadioSelectCard";
import { api } from "../lib/api";
import { naira } from "../lib/brand";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";
import FileDrop from "../components/FileDrop";
import type { PickedFile } from "../components/FileDrop";
import type { Booking, CurrentUser, RefundMethodId, RefundMethodOption } from "../types/dashboardTypes";

const REFUND_REASONS = [
  "Flight Cancelled by Airline",
  "Flight Delayed",
  "Schedule Change",
  "Personal / Medical Reasons",
  "Other",
];

export default function RequestRefundPage() {
  const { data, error, reload } = useLoad(async () => {
    const [booking, methods, user] = await Promise.all([api.getBooking(), api.getRefundMethodOptions(), api.getCurrentUser()]);
    return { booking, methods, user };
  });
  if (!data) return <PageContainer><LoadingState label="Loading your refund details..." error={error} onRetry={reload} /></PageContainer>;
  return <RefundForm {...data} />;
}

function RefundForm({ booking, methods, user }: { booking: Booking; methods: RefundMethodOption[]; user: CurrentUser }) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState("");
  const [reason, setReason] = useState(REFUND_REASONS[0]);
  const [selectedMethod, setSelectedMethod] = useState<RefundMethodId>("original");
  const [email, setEmail] = useState(user.email);
  const [payer, setPayer] = useState<"passenger" | "third-party">("passenger");
  const [proof, setProof] = useState<PickedFile[]>([]);
  const [documents, setDocuments] = useState<PickedFile[]>([]);
  const [message, setMessage] = useState("");

  async function handleSubmit() {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setFailed("Please enter a valid email address.");
    if (payer === "third-party" && !proof.length) return setFailed("Please add the acknowledgement letter or proof of payment.");
    setSubmitting(true);
    setFailed("");
    try {
      const res = await api.submitRefundRequest({ method: selectedMethod, email, reason, payer, message, documents, proof: payer === "third-party" ? proof[0] : undefined });
      navigate("/refund/submitted", { state: { result: res.result } });
    } catch (e) {
      setFailed((e as Error).message);
      setSubmitting(false);
    }
  }

  const flight = booking.originalFlight;
  const selectedTotal = methods.find((m) => m.id === selectedMethod)?.amount ?? 0;

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Request Refund</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Review your details and select your preferred refund method for flight {flight.flightNumber}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <StatusBanner
              tone="info"
              title="Refund Policy Information"
              message="You can cancel your refund request within 48 hours of submission. Once processed, you will receive a unique Tracking ID to monitor the status of your refund."
            />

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
              <h2 className="text-base font-bold text-slate-900">Reason for Refund</h2>
              <p className="mt-1 text-sm text-slate-500">Please select the reason you are requesting a refund.</p>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="focus-ring mt-4 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-800"
              >
                {REFUND_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Refund Options</h2>
              <div className="mt-4 space-y-4">
                {methods.map((method) => (
                  <RadioSelectCard
                    key={method.id}
                    selected={selectedMethod === method.id}
                    onSelect={() => setSelectedMethod(method.id)}
                    title={method.title}
                    description={method.description}
                    valueLabel={naira(method.amount)}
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
                  <FileDrop label="Acknowledgement letter or proof of payment" hint="PDF, JPG, PNG up to 10 MB each" files={proof} onChange={setProof} />
                </div>
              )}
              <div>
                <label htmlFor="refund-message" className="text-sm font-semibold text-slate-900">Message to Refund Team</label>
                <textarea id="refund-message" rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your situation or provide any additional context that may help process your refund..." className="focus-ring mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-500" />
                <p className="text-right text-xs text-slate-500">{message.length} characters</p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-900">Supporting Documents</p>
                <FileDrop multiple label="Supporting documents" hint="Boarding passes, receipts, correspondence — PDF, JPG, PNG up to 10 MB each" files={documents} onChange={setDocuments} />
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
                {submitting ? "Submitting..." : "Submit Refund Request"}
              </button>
            </div>
          </div>

          <aside className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:self-start">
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
              <p className="text-lg font-bold text-brand-700">{naira(selectedTotal)}</p>
            </div>
          </aside>
        </div>
      </div>
    </PageContainer>
  );
}