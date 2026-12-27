/* What the Skygrit server sends and expects. Times are UTC and amounts are in the smallest unit of the currency. */
export type Category = "REFUND" | "REBOOKING" | "REPROTECTION" | "ACCOMMODATION" | "COMPENSATION";
export type DisruptionType = "CANCELLATION" | "DELAY" | "SCHEDULE_CHANGE" | "MISSED_CONNECTION" | "DENIED_BOARDING";
export type Channel = "EMAIL" | "SMS" | "WHATSAPP";
export type Status = "PENDING" | "IN_PROGRESS" | "REVIEW" | "APPROVED" | "PROCESSING" | "SUCCESSFUL" | "FAILED" | "DECLINED" | "CANCELLED";

export interface DisruptedFlight { flightNumber: string; departureAirport: string; arrivalAirport: string; scheduledDeparture: string; disruptionType: DisruptionType; disruptionReason?: string | null; cabinType?: string | null }
export interface Profile {
  firstName: string; lastName: string; pnr: string; ticketNumber: string; email: string | null; phone: string | null;
  airline: { name: string; defaultCurrency: string; timezone: string };
  flights: DisruptedFlight[]; optOutChannels: Channel[];
}

export interface Share { ticketNumber: string; firstName: string; lastName: string; passengerType: string | null; covered: boolean; amountMinor: number | null; basis?: string | null; note: string | null }
export interface Terms { reason: string | null; amountMinor: number | null; currency: string | null; basis: string | null; passengers: Share[] | null }
export interface Option { category: Category; label: string; description: string | null; displayOrder: number; terms: Terms[]; conditions: string[] }
export interface Existing { reference: string; category: Category; status: Status }
export interface BookingPassenger { ticketNumber: string; firstName: string; lastName: string; passengerType: string | null; you: boolean; selectable: boolean; existingRequest: Existing | null }
export interface Options { flight: DisruptedFlight; existingRequest: Existing | null; passengers: BookingPassenger[]; options: Option[] }

export interface QuoteRequest { category: Category; reason?: string; flightNumber?: string; note?: string; tickets?: string[] }
export interface Quote { quoteId: string; category: Category; terms: Terms | null; otpSentTo: string; expiresAt: string; resendAvailableAt: string }
export interface BankDetails { accountNumber: string; accountName: string; bankCode: string }

export interface Fulfilment {
  paymentMethod?: string | null;
  flight?: { airlineName?: string | null; flightNumber?: string | null; departureAirport?: string | null; departureTerminal?: string | null; arrivalAirport?: string | null; arrivalTerminal?: string | null; departureAt?: string | null; arrivalAt?: string | null; cabinType?: string | null; seatNumber?: string | null; baggageAllowance?: string | null; pnr?: string | null; ticketNumber?: string | null } | null;
  accommodation?: { hotelName?: string | null; hotelAddress?: string | null; hotelPhone?: string | null; checkIn?: string | null; checkOut?: string | null; rooms?: number | null; roomType?: string | null; meals?: string[] | null; airportTransfer?: boolean | null; pickupLocation?: string | null } | null;
  compensation?: { type?: string | null; valueMinor?: number | null; voucherCode?: string | null; voucherExpiry?: string | null; milesAwarded?: number | null } | null;
}
export interface RequestView {
  reference: string; category: Category; status: Status; flightNumber: string; amountMinor: number | null; currency: string | null; note: string | null; submittedAt: string; updatedAt: string;
  passengers: Share[] | null; history: { status: Status; at: string; note: string | null }[] | null; fulfilment?: Fulfilment | null;
}
export interface Message { id: number; sender: "PASSENGER" | "STAFF"; body: string; sentAt: string }
export interface Doc { id: string; fileName: string; sizeBytes: number; uploadedBy: "PASSENGER" | "STAFF"; uploadedAt: string }
