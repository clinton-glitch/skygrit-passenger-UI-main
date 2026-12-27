import { Ban, Clock, Plane } from "lucide-react";
import type { DisruptedFlight } from "../types/api";
import { DISRUPTION, city, clockTime, day, plain, zoneName } from "../lib/words";

const Fact = ({ name, children }: { name: string; children: string }) => <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{name}</dt><dd className="mt-1 font-semibold text-slate-800">{children}</dd></div>;

/* The disrupted flight, as the airline's records have it. */
export default function FlightCard({ flight: f, passengers }: { flight: DisruptedFlight; passengers: number }) {
  const Icon = f.disruptionType === "CANCELLATION" ? Ban : Clock;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <p className="flex items-center gap-2 border-b border-slate-100 pb-4 text-sm font-semibold text-red-600"><Icon className="h-4 w-4" aria-hidden="true" />{DISRUPTION[f.disruptionType]}</p>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div><p className="text-3xl font-bold text-slate-900 sm:text-4xl">{f.departureAirport}</p><p className="mt-1 text-sm text-slate-500">{city(f.departureAirport)}</p></div>
        <div className="flex flex-1 items-center px-2 sm:px-8" aria-hidden="true"><span className="h-px flex-1 border-t border-dashed border-slate-300" /><Plane className="mx-3 h-6 w-6 shrink-0 rotate-45 text-brand-700" /><span className="h-px flex-1 border-t border-dashed border-slate-300" /></div>
        <div className="text-right"><p className="text-3xl font-bold text-slate-900 sm:text-4xl">{f.arrivalAirport}</p><p className="mt-1 text-sm text-slate-500">{city(f.arrivalAirport)}</p></div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-4">
        <Fact name="Flight Number">{f.flightNumber}</Fact>
        <Fact name="Scheduled Departure">{`${day(f.scheduledDeparture)}, ${clockTime(f.scheduledDeparture)} (${zoneName()})`}</Fact>
        <Fact name="Passengers">{String(passengers)}</Fact>
        <Fact name="Class">{plain(f.cabinType) || "Not given"}</Fact>
      </dl>
    </div>
  );
}
