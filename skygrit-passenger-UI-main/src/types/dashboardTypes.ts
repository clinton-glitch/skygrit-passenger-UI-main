export type FlightStatus = "on-time" | "delayed" | "cancelled";

export interface Airport {
  code: string;
  city: string;
  country: string;
  terminal?: string;
}

export interface Flight {
  id: string;
  flightNumber: string;
  operatedBy?: string;
  date: string; // display string, e.g. "Nov 15, 2023"
  isoDate: string; // ISO date for sorting/pagers
  departTime: string;
  arriveTime: string;
  from: Airport;
  to: Airport;
  passengers: number;
  cabinClass: string;
  aircraft?: string;
  status: FlightStatus;
  duration?: string;
  stops?: number;
  stopCode?: string;
  seatsLeft?: number;
  arrivesNextDay?: boolean;
}

export interface Passenger {
  id: string;
  name: string;
  type: "Adult" | "Child" | "Infant";
  eTicket: string;
}

export type RequestType =
  | "Refund"
  | "Rebooking"
  | "Reprotection"
  | "Accommodation"
  | "Compensation";

export type RequestStatus = "Pending" | "Review" | "In Progress" | "Approved" | "Declined";

export interface ActiveRequest {
  id: string;
  type: RequestType;
  subtitle: string;
  referenceId: string;
  dateSubmitted: string;
  timeSubmitted: string;
  status: RequestStatus;
  cancellable?: boolean;
}

export interface Hotel {
  id: string;
  name: string;
  photo: "hilton" | "marriott" | "holiday-inn";
  distanceFromAirport: string;
  amenities: string[];
  closestToAirport?: boolean;
  address?: string;
}

export interface HotelBookingResult {
  bookingReference: string;
  hotel: Hotel;
  checkIn: string;
  checkOut: string;
  guests: number;
  roomType: string;
  instructions: string[];
}

export interface CompensationOption {
  id: string;
  title: string;
  description: string;
  icon: "voucher" | "miles";
}

export interface ClaimSelection {
  passengerIds: string[];
  reason: string;
  optionId: string;
  message?: string;
}

/* What the system finds when it checks a compensation reason. */
export interface CompensationCheck {
  outcome: "eligible" | "review" | "not-eligible";
  title: string;
  message: string;
  needsMessage: boolean;
  /* Empty when the passenger is not eligible. */
  options: CompensationOption[];
}
 
export interface CompensationSubmissionResult {
  trackingId: string;
  estimatedProcessingTime: string;
}

export interface Booking {
  pnr: string;
  passengerName: string;
  bookingDate: string;
  originalFlight: Flight;
  cancellationReason?: string;
}

export type RefundMethodId = "original" | "voucher";

export interface RefundMethodOption {
  id: RefundMethodId;
  title: string;
  description: string;
  /* null means staff set the amount after a review. */
  amount: number | null;
  bonusLabel?: string;
}

export type TicketStatus = "cancelled" | "delayed" | "on-time" | "missed" | "no-show" | "denied-boarding" | "missed-connection";

export type DisruptionCause = "technical" | "operational" | "crew" | "overbooking" | "weather" | "security" | "air-traffic-control";

/* What the system finds when it checks a refund reason. */
export interface RefundCheck {
  reason: string;
  outcome: "full" | "partial" | "review" | "not-eligible";
  title: string;
  message: string;
  subtitle: string;
  needsMessage: boolean;
  /* Both are empty when the passenger is not eligible. */
  methods: RefundMethodOption[];
  breakdown: { label: string; paid: number | null; amount: number }[];
}

export interface RefundSubmissionResult {
  id: string;
  trackingId: string;
  method: RefundMethodId;
  methodLabel: string;
  amount: number | null;
  email: string;
}

export type RefundStepStatus = "done" | "current" | "pending";

export interface RefundStatusStep {
  label: string;
  status: RefundStepStatus;
  timestamp?: string;
}

export interface CurrentUser {
  name: string;
  pnr: string;
  email: string;
  phone: string;
}

export interface AccommodationStay {
  guests: number;
  nights: number;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  roomType: string;
}

/* A submitted request with the details shown on its status page. */
export interface RequestDetail extends ActiveRequest {
  amount: number;
  methodLabel?: string;
  reason?: string;
  email: string;
  processing?: string;
  cancelWindow?: string;
  steps: RefundStatusStep[];
}
