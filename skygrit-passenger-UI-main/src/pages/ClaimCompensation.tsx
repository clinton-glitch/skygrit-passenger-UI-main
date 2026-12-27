import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import LoadingState from "../components/Atoms/LoadingState";
import StatusBadge from "../components/Atoms/StatusBadge";
import StatusBanner from "../components/Atoms/StatusBanner";
import ErrorNote from "../components/Atoms/ErrorNote";
import StepHeader from "../components/Atoms/StepHeader";
import PassengerSelectRow from "../components/Atoms/PassengerSelectRow";
import CompensationOptionCard from "../components/CompensationOption";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import type { Booking, ClaimSelection, CompensationCheck, Passenger } from "../types/dashboardTypes";

export default function ClaimCompensationPage() {
  // Coming back from the review page keeps what was already chosen.
  const saved = useLocation().state as ClaimSelection | null;
  const { data, error, reload } = useLoad(async () => {
    const [booking, passengerList, reasons, savedCheck] = await Promise.all([api.getBooking(), api.getPassengers(), api.getCompensationReasons(), saved ? api.checkCompensationReason(saved.reason) : null]);
    return { booking, passengerList, reasons, savedCheck };
  });
  if (!data) return <PageContainer><LoadingState label="Loading your claim details..." error={error} onRetry={reload} /></PageContainer>;
  return <ClaimForm {...data} saved={saved} />;
}

interface ClaimFormProps {
  booking: Booking;
  passengerList: Passenger[];
  reasons: string[];
  saved: ClaimSelection | null;
  savedCheck: CompensationCheck | null;
}

function ClaimForm({ booking, passengerList, reasons, saved, savedCheck }: ClaimFormProps) {
  const navigate = useNavigate();
  const [selectedPassengerIds, setSelectedPassengerIds] = useState<string[]>(saved?.passengerIds ?? passengerList.map((p) => p.id));
  const [reason, setReason] = useState(saved?.reason ?? "");
  const [check, setCheck] = useState(savedCheck);
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState("");
  const latest = useRef(0);
  const [selectedOptionId, setSelectedOptionId] = useState(saved?.optionId ?? "");
  const [message, setMessage] = useState(saved?.message ?? "");

  /* The compensation options stay hidden until the reason has been checked. */
  async function chooseReason(next: string) {
    const turn = ++latest.current; // ignore a slow answer for a reason that has since changed
    setReason(next);
    setCheck(null);
    setCheckFailed("");
    setChecking(true);
    try {
      const found = await api.checkCompensationReason(next);
      if (turn === latest.current) {
        setCheck(found);
        setSelectedOptionId(found.options[0]?.id ?? "");
      }
    } catch (e) {
      if (turn === latest.current) setCheckFailed((e as Error).message);
    }
    if (turn === latest.current) setChecking(false);
  }

  function togglePassenger(id: string) {
    setSelectedPassengerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  function handleReview() {
    navigate("/compensation/review", {
      state: { passengerIds: selectedPassengerIds, reason, optionId: selectedOptionId, message: check?.needsMessage ? message.trim() : undefined },
    });
  }

  const flight = booking.originalFlight;
  const eligible = !!check && check.outcome !== "not-eligible";
  const canReview = eligible && selectedPassengerIds.length > 0 && !!selectedOptionId && (!check.needsMessage || !!message.trim());

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Claim Compensation</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Tell us why you are claiming for flight {flight.flightNumber}. We will check if you are eligible and show what you can get.
          </p>
        </div>

        <div className="space-y-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div>
            <StepHeader step={1} title="Disrupted Flight Information" />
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

          <div className="border-t border-slate-100 pt-8">
            <StepHeader step={2} title="Select Passengers" />
            <p className="mt-1 pl-10 text-sm text-slate-500">
              Select the passengers on this booking you are claiming compensation for.
            </p>
            <div className="mt-4 space-y-3">
              {passengerList.map((p) => (
                <PassengerSelectRow
                  key={p.id}
                  passenger={p}
                  selected={selectedPassengerIds.includes(p.id)}
                  onToggle={togglePassenger}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-8">
            <StepHeader step={3} title="Reason for Claim" />
            <p id="claim-reason-hint" className="mt-1 pl-10 text-sm text-slate-500">
              Choose a reason to check if you are eligible.
            </p>
            <select
              aria-label="Reason for claim"
              aria-describedby="claim-reason-hint"
              value={reason}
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
                  Checking if you are eligible...
                </p>
              )}
              {check && (
                <div className="mt-4">
                  <StatusBanner tone={check.outcome === "eligible" ? "info" : "warning"} title={check.title} message={check.message} />
                </div>
              )}
            </div>
            {checkFailed && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ErrorNote>{checkFailed}</ErrorNote>
                <button type="button" onClick={() => chooseReason(reason)} className="focus-ring rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Try again</button>
              </div>
            )}
            {check?.needsMessage && (
              <div className="mt-4">
                <label htmlFor="claim-message" className="text-sm font-semibold text-slate-900">What happened? *</label>
                <textarea id="claim-message" rows={4} maxLength={2000} required value={message} onChange={(e) => setMessage(e.target.value)} className="focus-ring mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800" />
              </div>
            )}
          </div>

          {eligible && <div className="border-t border-slate-100 pt-8">
            <StepHeader step={4} title="Compensation Preference" />
            <p className="mt-1 pl-10 text-sm text-slate-500">Select your preferred non-cash compensation option.</p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {check.options.map((option) => (
                <CompensationOptionCard
                  key={option.id}
                  option={option}
                  selected={selectedOptionId === option.id}
                  onSelect={() => setSelectedOptionId(option.id)}
                />
              ))}
            </div>
          </div>}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="focus-ring rounded-lg border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            {eligible && <button
              type="button"
              onClick={handleReview}
              disabled={!canReview}
              className="focus-ring rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Review Claim Details
            </button>}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}