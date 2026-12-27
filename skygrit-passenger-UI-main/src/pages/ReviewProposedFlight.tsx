import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import StatusBanner from "../components/Atoms/StatusBanner";
import LoadingState from "../components/Atoms/LoadingState";
import { api } from "../lib/api";
import { originalFlight } from "../lib/choices";
import { getFlights } from "../lib/connectors";
import { DISRUPTION } from "../lib/words";
import NotOffered from "../components/NotOffered";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";
import ProposedFlightCard, { FlightChangeActionPanel, OriginalFlightPreview } from "../components/AlternativeFlightComponents";

export default function ReviewAlternativeFlightPage() {
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(async () => { const o = await api.getOptions(); return { o, ...(await getFlights(o)) }; });
  const [accepting, setAccepting] = useState(false);
  const [failed, setFailed] = useState("");

  async function handleAccept() {
    if (!data) return;
    setAccepting(true);
    setFailed("");
    try {
      const f = data.proposed;
      const next = await api.choose("REPROTECTION", data.o, `Accepted flight: ${f.flightNumber}, ${f.from.code} to ${f.to.code}, ${f.date}, departs ${f.departTime}.`, { flightId: f.id }, [["New flight", f.flightNumber], ["Departs", `${f.date}, ${f.departTime}`], ["Extra cost", "₦0"]]);
      navigate("/confirm", { state: next });
    } catch (e) {
      setFailed((e as Error).message);
      setAccepting(false);
    }
  }

  if (!data) {
    return (
      <PageContainer>
        <LoadingState label="Finding your alternative flight..." error={error} onRetry={reload} />
      </PageContainer>
    );
  }
  if (!data.o.options.some((o) => o.category === "REPROTECTION")) return <NotOffered options={data.o} title="An alternative flight" />;
  const flight = data.proposed;

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            We've found an alternative flight for you
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Your original flight was disrupted ({DISRUPTION[data.o.flight.disruptionType].toLowerCase()}). This is the next available flight to {flight.to.city}. Please review the details below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <StatusBanner
              tone="info"
              title="No additional cost"
              message="Accept this flight and the airline will confirm your seat and issue your new ticket."
            />

            <ProposedFlightCard flight={flight} />
            <OriginalFlightPreview flight={originalFlight(data.o)} />
          </div>

          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ErrorNote>{failed}</ErrorNote>
          <FlightChangeActionPanel
            title="What would you like to do?"
            fees={[
              { label: "Change Fees", value: "Waived", waived: true },
              { label: "Fare Difference", value: "Waived", waived: true },
            ]}
            totalLabel="Total Additional Cost"
            totalValue="₦0"
            primaryLabel="Accept Proposed Flight"
            onPrimaryAction={handleAccept}
            primaryLoading={accepting}
            secondaryLabel="Explore Other Flights"
            secondaryTo="/rebook"
            disclaimer="By accepting, you ask the airline to move you to this flight. We'll email you when it's confirmed."
          />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}