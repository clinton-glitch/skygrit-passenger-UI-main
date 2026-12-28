import type { Options } from "../types/api";
import type { CompensationOption, Flight, Hotel, Passenger } from "../types/choices";
import { brand } from "./brand";
import { getSession } from "./http";
import { city, day, money, plain, zone } from "./words";

/* SAMPLE FLIGHTS AND HOTELS, used by lib/connectors.ts until the API lists real ones. They follow the passenger's real route, date and cabin,
   and the one picked is sent to the airline with the request. */
const MINUTE = 60_000, DAY = 1440 * MINUTE;
const iso = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: zone() });
const clock = (t: number) => new Date(t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: zone() });

const picked = (o: Options) => o.passengers.filter((p) => p.selectable);
export const travellers = (o: Options): Passenger[] => picked(o).map((p) => ({ id: p.ticketNumber, name: `${p.firstName} ${p.lastName}`, type: plain(p.passengerType) || "Adult", eTicket: p.ticketNumber }));

function flight(o: Options, id: string, departs: number, minutes: number, more: Partial<Flight>): Flight {
  const arrives = departs + minutes * MINUTE;
  const place = (code: string) => ({ code, city: city(code) || code });
  const known = getSession()?.profile.flights.find((f) => f.flightNumber === o.flight.flightNumber);
  return {
    id, flightNumber: o.flight.flightNumber, operatedBy: brand.name, isoDate: iso(departs), departTime: clock(departs), arriveTime: clock(arrives),
    date: new Date(departs).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: zone() }),
    from: place(o.flight.departureAirport), to: place(o.flight.arrivalAirport), passengers: picked(o).length, cabinClass: plain(known?.cabinType) || "Economy",
    duration: `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`, stops: 0, arrivesNextDay: iso(arrives) !== iso(departs), ...more,
  };
}
/* A flight from the API, ready for the screens. */
export const toFlight = (o: Options, f: { id: string; flightNumber: string; operatedBy?: string; departureAt: string; arrivalAt: string; cabinType?: string; aircraft?: string; stops?: number; stopCode?: string; seatsLeft?: number }) => {
  const { departureAt, arrivalAt, cabinType, ...rest } = f;
  return flight(o, f.id, Date.parse(departureAt), Math.round((Date.parse(arrivalAt) - Date.parse(departureAt)) / MINUTE), { ...rest, ...(cabinType ? { cabinClass: plain(cabinType) } : {}) });
};
const start = (o: Options) => Date.parse(o.flight.scheduledDeparture);
const near = (o: Options, add: number) => o.flight.flightNumber.replace(/\d+$/, (n) => String(Number(n) + add));

/* The disrupted flight itself. Only real details are shown: the server sends the cabin, and the arrival time and aircraft come from GET /flights. */
export interface OriginalMore { arrivalAt?: string | null; cabinType?: string | null; aircraft?: string | null }
export const originalFlight = (o: Options, more: OriginalMore = {}) => {
  const cabin = more.cabinType ?? getSession()?.profile.flights.find((f) => f.flightNumber === o.flight.flightNumber)?.cabinType;
  return flight(o, "original", start(o), 150, { arriveTime: more.arrivalAt ? clock(Date.parse(more.arrivalAt)) : "", date: day(o.flight.scheduledDeparture), cabinClass: plain(cabin), aircraft: more.aircraft ?? undefined });
};
export const proposedFlight = (o: Options) => flight(o, "sample-0", start(o) + DAY, 150, { flightNumber: near(o, 2), aircraft: "Boeing 737-800" });
export const rebookFlights = (o: Options): Flight[] => [1, 2, 3].flatMap((d) => [
  flight(o, `sample-${d}a`, start(o) + d * DAY, 150, { flightNumber: near(o, 2) }),
  flight(o, `sample-${d}b`, start(o) + d * DAY + 270 * MINUTE, 150, { flightNumber: near(o, 4) }),
  flight(o, `sample-${d}c`, start(o) + d * DAY - 240 * MINUTE, 330, { flightNumber: near(o, 100), operatedBy: "Partner airline", stops: 1, stopCode: ["ADD", "EBB", "DAR"].find((c) => ![o.flight.departureAirport, o.flight.arrivalAirport].includes(c)) }),
]);
export const hotels = (o: Options): Hotel[] => {
  const at = o.flight.departureAirport;
  return [
    { id: "sample-1", name: "Airport Hilton", photo: "hilton", distanceFromAirport: `1.2 miles from ${at}`, amenities: ["Free Wi-Fi", "24/7 Shuttle", "Breakfast"], closestToAirport: true },
    { id: "sample-2", name: "Marriott Courtyard", photo: "marriott", distanceFromAirport: `2.5 miles from ${at}`, amenities: ["Free Wi-Fi", "24/7 Shuttle", "Pool"] },
    { id: "sample-3", name: "Holiday Inn Express", photo: "holiday-inn", distanceFromAirport: `3.0 miles from ${at}`, amenities: ["Free Wi-Fi", "Hourly Shuttle", "Breakfast"] },
  ];
};
export const stay = (o: Options) => ({ guests: picked(o).length, nights: 1, checkIn: day(o.flight.scheduledDeparture), checkOut: day(new Date(start(o) + DAY).toISOString()) });

/* A voucher is worth 10% more than the amount the airline works out. */
export const BONUS = 0.1;
export const withBonus = (minor: number) => Math.round(minor * (1 + BONUS));
export const compensationOptions = (minor: number | null, currency?: string | null): CompensationOption[] => [
  { id: "voucher", icon: "voucher", title: "Skygrit Travel Voucher", description: `${minor === null ? "Get a voucher" : `Get a voucher worth ${money(withBonus(minor), currency)}`} towards your next flight. Includes a +10% bonus value. Valid for 12 months.` },
  { id: "miles", icon: "miles", title: "40,000 SkyMiles", description: "Bonus miles credited to your frequent flyer account. Can be used for upgrades or flights." },
];
