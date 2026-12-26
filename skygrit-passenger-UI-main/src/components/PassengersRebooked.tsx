import type { Passenger } from "../types/dashboardTypes";

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("").toUpperCase();

export default function PassengersRebooked({ passengers, issued }: { passengers: Passenger[]; issued?: boolean }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left">
      <h2 className="border-b border-slate-100 px-6 py-4 text-base font-bold text-slate-900">Passengers Rebooked</h2>
      <ul>
        {passengers.map((p) => (
          <li key={p.id} className="flex items-center gap-3 border-b border-slate-100 px-6 py-4 text-sm last:border-0">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-700 font-semibold text-white">{initials(p.name)}</span>
            <div>
              <p className="font-semibold text-slate-900">{p.name} ({p.type})</p>
              <p className="mt-0.5 text-xs text-slate-500">Ticket: 016-{p.eTicket}{issued ? "" : " \u2022 eTicket will be reissued"}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
