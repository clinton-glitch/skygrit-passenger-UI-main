import type { Options, Profile, RequestView } from "../types/api";
import type { Flight, Hotel } from "../types/choices";
import type { OriginalMore } from "./choices";
import { hotels as sampleHotels, originalFlight, proposedFlight, rebookFlights, stay as sampleStay, toFlight } from "./choices";
import { ApiError, http, optional } from "./http";
import { testPnr } from "./testTickets";
import { day } from "./words";

/* Connectors for features the UI has and the server doesn't yet. Each one calls the endpoint described in
   docs/API_CONNECTORS.md. Until the server has it, the connector uses the fallback, so the UI never changes. */
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

/* GET /passenger/flights */
interface ApiFlight { id: string; flightNumber: string; operatedBy?: string; departureAt: string; arrivalAt: string; cabinType?: string; aircraft?: string; stops?: number; stopCode?: string; seatsLeft?: number }
export async function getFlights(o: Options): Promise<{ original: Flight; proposed: Flight; flights: Flight[] }> {
  const r = await optional<{ proposedFlightId?: string; original?: OriginalMore; flights: ApiFlight[] }>(`/flights?flightNumber=${encodeURIComponent(o.flight.flightNumber)}`);
  const original = originalFlight(o, r?.original);
  if (!r?.flights?.length) return { original, proposed: proposedFlight(o), flights: rebookFlights(o) };
  const flights = r.flights.map((f) => toFlight(o, f));
  return { original, flights, proposed: flights.find((f) => f.id === r.proposedFlightId) ?? flights[0] };
}

/* GET /passenger/hotels */
export async function getHotels(o: Options): Promise<{ hotels: Hotel[]; stay: ReturnType<typeof sampleStay> }> {
  const r = await optional<{ checkIn: string; checkOut: string; hotels: Omit<Hotel, "photo">[] }>(`/hotels?flightNumber=${encodeURIComponent(o.flight.flightNumber)}`);
  if (!r?.hotels?.length) return { hotels: sampleHotels(o), stay: sampleStay(o) };
  return { hotels: r.hotels, stay: { ...sampleStay(o), nights: Math.round((Date.parse(r.checkOut) - Date.parse(r.checkIn)) / 86_400_000), checkIn: day(r.checkIn), checkOut: day(r.checkOut) } };
}

/* POST /passenger/requests/{reference}/cancel. The fallback asks the airline in a message. */
export const CANCEL = "Please cancel this request.";
export async function cancelRequest(reference: string) {
  const at = `/requests/${encodeURIComponent(reference)}`;
  if (await optional<RequestView>(`${at}/cancel`, json("POST", {}))) return;
  await http(`${at}/messages`, json("POST", { body: CANCEL }));
}

/* POST /passenger/auth/login with a ticket number alone, or a PNR and a ticket number (or first name). For a ticket number alone the server answers 400 / 90 until it can find a booking
   without a PNR; until then the PNR comes from lib/testTickets.ts. */
export interface SignIn { bookingReference?: string; ticketNumber?: string; lastName: string; firstName?: string }
export async function signIn(details: SignIn) {
  const send = (body: object) => http<{ accessToken: string; expiresAt: string; passenger: Profile }>("/auth/login", json("POST", body));
  try { return await send(details); } catch (e) {
    if (!(e instanceof ApiError) || e.code !== "90" || details.bookingReference) throw e;
    const bookingReference = testPnr(details.ticketNumber ?? "");
    if (!bookingReference) throw new ApiError("No booking found", 401, "97");
    return send({ ...details, bookingReference });
  }
}

/* Extra fields on POST /passenger/requests/quote. The server ignores them today, so the note carries the same words. */
export interface Choice { selection?: { flightId?: string; hotelId?: string }; payoutMethod?: "ORIGINAL" | "BANK" | "VOUCHER" | "MILES" }
