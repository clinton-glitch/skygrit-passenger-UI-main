import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import StatusBanner from "../components/Atoms/StatusBanner";
import LoadingState from "../components/Atoms/LoadingState";
import { api } from "../lib/api";
import { travellers } from "../lib/choices";
import { getFlights } from "../lib/connectors";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";
import PassengersRebooked from "../components/PassengersRebooked";
import { RebookDetails } from "../components/RebookFlightCards";

export default function ReviewSelectedFlightPage() {
  const navigate = useNavigate();
  const { flightId } = useParams<{ flightId: string }>();
  const { data, error, reload } = useLoad(async () => { const o = await api.getOptions(); return { o, ...(await getFlights(o)) }; });
  const [accepting, setAccepting] = useState(false);
  const [failed, setFailed] = useState("");
  const selectedFlight = data?.o.options.some((o) => o.category === "REBOOKING") && data.flights.find((f) => f.id === flightId);

  async function handleAccept() {
    if (!data || !selectedFlight) return;
    setAccepting(true);
    setFailed("");
    try {
      const f = selectedFlight;
      const next = await api.choose("REBOOKING", data.o, `Chosen flight: ${f.flightNumber} (${f.operatedBy}), ${f.from.code} to ${f.to.code}, ${f.date}, departs ${f.departTime}.`, { flightId: f.id }, [["New flight", f.flightNumber], ["Departs", `${f.date}, ${f.departTime}`]], `/rebook/${f.id}`);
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
          title="This flight is not yet confirmed"
          message={`Please review the details below and choose "Confirm Rebooking". The airline will confirm your seats and any fare difference.`}
        />

        <RebookDetails heading="New Flight Itinerary" selectedFlight={selectedFlight} />

        <PassengersRebooked passengers={travellers(data.o)} />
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