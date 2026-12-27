/* What a passenger can pick from. The API has no list of these yet, so lib/choices.ts fills them in. */
export interface Airport { code: string; city: string; terminal?: string }
export interface Flight { id: string; flightNumber: string; operatedBy?: string; date: string; isoDate: string; departTime: string; arriveTime: string; from: Airport; to: Airport; passengers: number; cabinClass: string; aircraft?: string; duration?: string; stops?: number; stopCode?: string; seatsLeft?: number; arrivesNextDay?: boolean }
export interface Hotel { id: string; name: string; photo?: "hilton" | "marriott" | "holiday-inn"; photoUrl?: string; distanceFromAirport: string; amenities: string[]; closestToAirport?: boolean }
export interface CompensationOption { id: "voucher" | "miles"; title: string; description: string; icon: "voucher" | "miles" }
export interface Passenger { id: string; name: string; type: string; eTicket: string }
