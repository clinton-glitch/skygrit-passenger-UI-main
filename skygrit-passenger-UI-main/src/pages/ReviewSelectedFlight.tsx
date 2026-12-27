import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import StatusBanner from "../components/Atoms/StatusBanner";
import LoadingState from "../components/Atoms/LoadingState";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";
import type { ConfirmState } from "../types/dashboardTypes";
import PassengersRebooked from "../components/PassengersRebooked";
import { RebookDetails } from "../components/RebookFlightCards";

export default function ReviewSelectedFlightPage() {
  const navigate = useNavigate();
  const { flightId } = useParams<{ flightId: string }>();
  const { data, error, reload } = useLoad(async () => ({ rebook: await api.getRebookOptions(), passengers: await api.getPassengers() }));
  const [accepting, setAccepting] = useState(false);
  const [failed, setFailed] = useState("");
  const selectedFlight = data?.rebook.find((f) => f.id === flightId);

  async function handleAccept() {
    if (!selectedFlight) return;
    setAccepting(true);
    setFailed("");
    try {
      const f = selectedFlight;
      const ticket = await api.requestCode({ type: "rebook", flightId: f.id });
      const next: ConfirmState = {
        ticket, heading: "Confirm your rebooking", button: "Confirm rebooking", back: { to: `/rebook/${f.id}` },
        summary: [["New flight", f.flightNumber], ["Route", `${f.from.city} to ${f.to.city}`], ["Departs", `${f.date}, ${f.departTime}`]],
      };
      navigate("/confirm", { state: next });
    } catch (e) {
      setFailed((e as Error).message);
      setAccepting(false);
    }
  }

  if (!data) {
    return (
      <PageContainer>
        <LoadingState label="Finding your flight..." error={error} onRetry={reload} />
      </PageContainer>
    );
  }

  // A stale or mistyped flightId in the URL shouldn't render a card full of blanks
  // or let the person confirm a booking for nothing.
  if (!selectedFlight) {
    return (
      <PageContainer>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-16 text-center">
          <p className="text-lg font-semibold text-slate-900">We couldn't find that flight</p>
          <p className="text-sm text-slate-500">
            It may have expired or the link is out of date. Please choose a flight again.
          </p>
          <BackLink to="/rebook" label="Back to Flight Options" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="mx-auto flex flex-col gap-6 justify-center">
        <BackLink to="/rebook" label="Back to Flight Options" />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Review Selected Flight</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Please review your selected flight details before confirming your rebooking.
          </p>
        </div>

        <StatusBanner
          tone="warning"
          title="Action Required to Secure Seats"
          message={`This flight is not yet confirmed. Please review the details below and click "Confirm Rebooking" to secure your seats. Seat availability is limited.`}
        />

        <RebookDetails heading="New Flight Itinerary" selectedFlight={selectedFlight} />

        <PassengersRebooked passengers={data.passengers} />
        <ErrorNote>{failed}</ErrorNote>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            className="focus-ring rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            onClick={() => navigate("/rebook")}
          >
            Cancel & Go Back
          </button>
          <button
            type="button"
            disabled={accepting}
            className="focus-ring rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
            onClick={handleAccept}
          >
            {accepting ? "Sending your code..." : "Confirm Rebooking"}
          </button>
        </div>
      </div>
    </PageContainer>
  );
}