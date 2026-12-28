import { useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../components/PageContainer";
import FlightCard from "../components/FlightCard";
import LoadingState from "../components/Atoms/LoadingState";
import MessagePreferences from "../components/MessagePreferences";
import OptionCard from "../components/DashboardOptionCard";
import RequestList from "../components/RequestList";
import StatusBanner from "../components/Atoms/StatusBanner";
import { api } from "../lib/api";
import { getSession, saveSession } from "../lib/http";
import { useLoad } from "../lib/useLoad";
import { DISRUPTION, OPTION, day, plain } from "../lib/words";
import type { Option } from "../types/api";

/* A booking can have more than one disrupted flight. Everything below follows the one chosen here. */
export default function DashboardPage() {
  const session = getSession()!;
  const { flights } = session.profile;
  const [chosen, setChosen] = useState(session.flight);
  const choose = (flight: string) => { saveSession({ ...getSession()!, flight }); setChosen(flight); };
  return (
    <PageContainer>
      <div className="space-y-10">
        {flights.length > 1 && (
          <div><label htmlFor="flight" className="block font-semibold">Which flight is this about?</label>
            <select id="flight" value={chosen} onChange={(e) => choose(e.target.value)} className="focus-ring mt-2 h-12 w-full max-w-md rounded-lg border border-slate-300 bg-white px-4">{flights.map((f) => <option key={f.flightNumber} value={f.flightNumber}>{f.flightNumber}, {f.departureAirport} to {f.arrivalAirport}, {day(f.scheduledDeparture)}</option>)}</select></div>
        )}
        <Trip key={chosen} />
        <MessagePreferences />
      </div>
    </PageContainer>
  );
}

function Trip() {
  const { data, error, reload } = useLoad(async () => { const [options, requests] = await Promise.all([api.getOptions(), api.getRequests()]); const asked = (await Promise.all(requests.map(async (r) => ((await api.cancelAsked(r).catch(() => false)) ? r.reference : "")))).filter(Boolean); return { ...options, requests, asked }; }, 60_000);
  if (!data) return <LoadingState label="Loading your booking..." error={error} onRetry={reload} />;

  const known = getSession()?.profile.flights.find((f) => f.flightNumber === data.flight.flightNumber);
  const flight = { ...known, ...data.flight };
  const options = data.options.filter((o) => OPTION[o.category]).sort((a, b) => a.displayOrder - b.displayOrder);
  const first = options.find((o) => o.category === "REPROTECTION");
  const mine = data.existingRequest;
  const card = (o: Option, recommended = false) => {
    const past = data.requests.find((r) => r.category === o.category);
    return <OptionCard key={o.category} icon={OPTION[o.category].icon} title={o.label} description={o.description ?? OPTION[o.category].text} ctaLabel={OPTION[o.category].button} to={OPTION[o.category].path} recommended={recommended} {...(past ? { secondaryText: "Already applied?", secondaryLabel: "Track Status", secondaryTo: `/requests/${past.reference}` } : {})} />;
  };

  return (
    <>
      <StatusBanner title={`Booking Status: ${DISRUPTION[flight.disruptionType]}`} message={known?.disruptionReason ? `Flight ${flight.flightNumber} was disrupted. Reason given by the airline: ${plain(known.disruptionReason)}.` : `Flight ${flight.flightNumber} was disrupted. You can see what the airline offers below.`} />
      <FlightCard flight={flight} passengers={data.passengers.length} />
      <section>
        <h1 className="text-xl font-semibold text-slate-900">Available Options</h1>
        {mine && <p className="mt-3 rounded-lg bg-brand-50 px-4 py-3 text-brand-800">You already have a request for this flight. <Link to={`/requests/${mine.reference}`} className="focus-ring font-semibold underline">See {mine.reference}</Link>{options.length > 0 && ". You can still choose an option for the other passengers on your booking."}</p>}
        {options.length > 0 ? <>
          <p className="mt-1.5 text-base text-slate-500">Please select one of the following options to manage your disrupted flight.</p>
          {first && <div className="mt-9">{card(first, true)}</div>}
          <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">{options.filter((o) => o !== first).map((o) => card(o))}</div>
        </> : !mine && <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">There are no online options for this flight right now. Please contact the airline.</p>}
      </section>
      <RequestList requests={data.requests} asked={data.asked} onChange={reload} />
    </>
  );
}
