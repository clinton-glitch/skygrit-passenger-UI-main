import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLoad } from "../lib/useLoad";
import { api } from "../lib/api";
import { originalFlight } from "../lib/choices";
import { getFlights } from "../lib/connectors";
import NotOffered from "../components/NotOffered";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import FlightResultCard from "../components/RebookFlightCards";
import LoadingState from "../components/Atoms/LoadingState"

export const RebookOptions = () => {
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(async () => { const o = await api.getOptions(); return { o, ...(await getFlights(o)) }; });
  const [shift, setShift] = useState(0);

  if (!data) {
    return (
      <PageContainer>
        <LoadingState label="Searching for flights..." error={error} onRetry={reload} />
      </PageContainer>
    );
  }

  if (!data.o.options.some((o) => o.category === "REBOOKING")) return <NotOffered options={data.o} title="Rebooking" />;
  const original = originalFlight(data.o), rebook = data.flights;
  // Opens on the first day with flights; the arrows move one day at a time.
  const searchDate = new Date(`${rebook[0]?.isoDate ?? original.isoDate}T00:00`);
  searchDate.setDate(searchDate.getDate() + shift);
  const iso = `${searchDate.getFullYear()}-${String(searchDate.getMonth() + 1).padStart(2, "0")}-${String(searchDate.getDate()).padStart(2, "0")}`;
  const flights = rebook.filter((f) => f.isoDate === iso);
  const { from, to } = original;
  const formattedDate = searchDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Select a New Flight</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Choose an alternative flight for your journey from {from.city} ({from.code}) to {to.city} (
            {to.code}).
          </p>
        </div>

        {/* Route + date pager */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 text-lg font-bold text-slate-900">
            <span>
              {from.city} ({from.code})
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>
              {to.city} ({to.code})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={iso <= original.isoDate}
              onClick={() => setShift(shift - 1)}
              aria-label="Previous day"
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800">
              <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
              {formattedDate}
            </span>
            <button
              type="button"
              onClick={() => setShift(shift + 1)}
              aria-label="Next day"
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6 pt-3">
          {flights.map((flight, index) => (
            <FlightResultCard
              key={flight.id}
              flight={flight}
              recommended={index === 0}
              onSelect={(id) => navigate(`/rebook/${id}`)}
            />
          ))}
          {flights.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-slate-600">
              <p>No flights available on this day.</p>
              <button type="button" onClick={() => setShift(0)} className="focus-ring mt-2 font-semibold text-brand-700 hover:underline">Go to the next day with flights</button>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
};

export default RebookOptions;