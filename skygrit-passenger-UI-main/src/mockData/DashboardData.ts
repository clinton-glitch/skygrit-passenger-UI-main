import type {
  AccommodationStay,
  Booking,
  CompensationOption,
  Conversation,
  DisruptionCause,
  Flight,
  Hotel,
  Passenger,
  RequestDetail,
  TicketStatus,
} from "../types/dashboardTypes";

export const currentUser = {
  name: "Michael Robertson",
  pnr: "X7B9Q2",
  email: "m.robertson@example.com",
  phone: "+1 (555) 123-4567",
};

export const passengers: Passenger[] = [
  { id: "p1", name: "Michael Robertson", type: "Adult", eTicket: "8392019284" },
];

export const originalFlight: Flight = {
  id: "sg-402",
  flightNumber: "SG-402",
  date: "Nov 15, 2023",
  isoDate: "2023-11-15",
  departTime: "08:30 AM",
  arriveTime: "8:15 PM",
  from: { code: "JFK", city: "New York", country: "USA" },
  to: { code: "LHR", city: "London", country: "UK" },
  passengers: 1,
  cabinClass: "Economy",
  status: "cancelled",
};

/* Why the airline's records say the flight was disrupted. Compensation depends on this. */
export const disruptionCause: DisruptionCause = "technical";
export const causeText: Record<DisruptionCause, string> = {
  technical: "a technical problem with the aircraft",
  operational: "an operational problem",
  crew: "a crew shortage",
  overbooking: "overbooking",
  weather: "severe weather conditions at the destination",
  security: "a security threat",
  "air-traffic-control": "air traffic control restrictions",
};

export const booking: Booking = {
  pnr: currentUser.pnr,
  passengerName: currentUser.name,
  bookingDate: "Oct 12, 2023",
  originalFlight,
  cancellationReason: `We regret to inform you that your upcoming flight SG-402 has been cancelled due to ${causeText[disruptionCause]}.`,
};

export const proposedFlight: Flight = {
  id: "sg-405",
  flightNumber: "SG-405",
  date: "Thursday, Nov 16, 2023",
  isoDate: "2023-11-16",
  departTime: "10:00 AM",
  arriveTime: "9:45 PM",
  from: { code: "JFK", city: "New York", country: "USA" },
  to: { code: "LHR", city: "London", country: "UK" },
  passengers: 1,
  cabinClass: "Economy",
  aircraft: "Boeing 777",
  status: "on-time",
};

export const rebookOptions: Flight[] = [
  {
    id: "sg-410",
    flightNumber: "SG-410",
    operatedBy: "Skygrit Airlines",
    date: "Thu, Nov 16, 2023",
    isoDate: "2023-11-16",
    departTime: "10:00 AM",
    arriveTime: "10:00 PM",
    from: { code: "JFK", city: "New York", country: "USA", terminal: "Terminal 4" },
    to: { code: "LHR", city: "London", country: "UK", terminal: "Terminal 3" },
    passengers: 1,
    cabinClass: "Economy",
    status: "on-time",
    duration: "7h 00m",
    stops: 0,
    seatsLeft: 4,
  },
  {
    id: "sg-412",
    flightNumber: "SG-412",
    operatedBy: "Skygrit Airlines",
    date: "Thu, Nov 16, 2023",
    isoDate: "2023-11-16",
    departTime: "02:30 PM",
    arriveTime: "02:45 AM",
    from: { code: "JFK", city: "New York", country: "USA", terminal: "Terminal 4" },
    to: { code: "LHR", city: "London", country: "UK", terminal: "Terminal 3" },
    passengers: 1,
    cabinClass: "Economy",
    status: "on-time",
    duration: "7h 15m",
    stops: 0,
    arrivesNextDay: true,
  },
  {
    id: "sg-820",
    flightNumber: "SG-820",
    operatedBy: "Global Airways (Partner)",
    date: "Thu, Nov 16, 2023",
    isoDate: "2023-11-16",
    departTime: "08:00 AM",
    arriveTime: "11:30 PM",
    from: { code: "JFK", city: "New York", country: "USA", terminal: "Terminal 4" },
    to: { code: "LHR", city: "London", country: "UK", terminal: "Terminal 3" },
    passengers: 1,
    cabinClass: "Economy",
    status: "on-time",
    duration: "10h 30m",
    stops: 1,
    stopCode: "BOS",
  },
];

export const hotels: Hotel[] = [
  {
    id: "h1",
    name: "JFK Airport Hilton",
    photo: "hilton",
    distanceFromAirport: "1.2 miles from JFK",
    amenities: ["Free Wi-Fi", "24/7 Shuttle", "Breakfast"],
    closestToAirport: true,
    address: "144-02 135th Ave, Jamaica, NY 11436",
  },
  {
    id: "h2",
    name: "Marriott Courtyard",
    photo: "marriott",
    distanceFromAirport: "2.5 miles from JFK",
    amenities: ["Free Wi-Fi", "24/7 Shuttle", "Pool"],
    address: "135-30 140th St, Jamaica, NY 11436",
  },
  {
    id: "h3",
    name: "Holiday Inn Express",
    photo: "holiday-inn",
    distanceFromAirport: "3.0 miles from JFK",
    amenities: ["Free Wi-Fi", "Hourly Shuttle", "Breakfast"],
    address: "144-15 Rockaway Blvd, Jamaica, NY 11436",
  },
];

export const compensationOptions: CompensationOption[] = [
  {
    id: "voucher",
    title: "Skygrit Travel Voucher",
    description:
      "Get a voucher worth ₦814,000 towards your next flight. Includes a +10% bonus value. Valid for 12 months.",
    icon: "voucher",
  },
  {
    id: "miles",
    title: "40,000 SkyMiles",
    description:
      "Bonus miles credited immediately to your frequent flyer account. Can be used for upgrades or flights.",
    icon: "miles",
  },
];

/* Compensation rules, from the Compensation tab of the staff portal's policy.
   status is what the airline's records must say for the reason to apply. A reason without one is decided by staff. */
export const coveredCauses: DisruptionCause[] = ["technical", "operational", "crew", "overbooking"];
export const compensationRules: { reason: string; status?: TicketStatus }[] = [
  { reason: "Flight Cancellation (Airline Fault)", status: "cancelled" },
  { reason: "Flight Delay (3+ Hours)", status: "delayed" },
  { reason: "Denied Boarding", status: "denied-boarding" },
  { reason: "Missed Connection", status: "missed-connection" },
  { reason: "Other" },
];

/* The request shown on the dashboard when the app opens. */
export const activeRequests: RequestDetail[] = [
  {
    id: "r1",
    type: "Refund",
    subtitle: "Full Ticket Refund",
    referenceId: "RF-99824X",
    dateSubmitted: "Oct 24, 2023",
    timeSubmitted: "2:32 PM",
    status: "Pending",
    cancellable: true,
    amount: 882000,
    methodLabel: "Original Payment (Visa **4242)",
    reason: "Flight Cancellation",
    email: currentUser.email,
    processing: "5-7 Business Days",
    cancelWindow: "1 day, 14 hours",
    steps: [
      { label: "Submitted", status: "done", timestamp: "Nov 15, 10:30 AM" },
      { label: "In Review", status: "current", timestamp: "Nov 16, 09:15 AM" },
      { label: "Approved", status: "pending" },
      { label: "Refund Issued", status: "pending" },
    ],
  },
];

/* What has been said and sent about each sample request, by its id. */
export const requestConversations: Record<string, Conversation> = {
  r1: {
    messages: [{ id: "m1", from: "airline", body: "Hello Michael, we have received your refund request and are reviewing it. Please add your boarding pass if you still have it.", sentAt: "Nov 16, 9:20 AM" }],
    documents: [{ id: "d1", name: "ticket-receipt.pdf", size: "184 KB", addedAt: "Nov 15, 10:30 AM" }],
  },
};

/* What was paid for the ticket. Refund amounts are worked out from this. */
export const farePaid = [
  { label: "Base Fare", amount: 594000 },
  { label: "Taxes & Govt. Fees", amount: 10000 },
  { label: "Fuel Surcharge", amount: 5000 },
  { label: "Airport Service Fees", amount: 1000 },
  { label: "Ancillary (Seat + Bag)", amount: 0 },
];
export const voucherBonus = 0.1;

/* What the airline's records say happened to this ticket. */
export const ticketStatus: TicketStatus = "cancelled";

/* Refund rules from the "Airline Cancellation & Refund rules" tab, using the Yanky ticket class.
   status is what the airline's records must say for the reason to apply.
   base and other are the parts of the base fare and of the remaining charges that are refunded.
   A reason without rates is decided by staff. */
export const refundRules: { reason: string; status?: TicketStatus; rates?: { base: number; other: number; penalty: number } }[] = [
  { reason: "Flight Cancellation by Airline", status: "cancelled", rates: { base: 1, other: 1, penalty: 0 } },
  { reason: "Delay (3 hours or more)", status: "delayed", rates: { base: 0.7, other: 0.01, penalty: 1000 } },
  { reason: "Personal Reason (48 hours or more before the flight)", status: "on-time", rates: { base: 1, other: 1, penalty: 500 } },
  { reason: "Missed Flight", status: "missed", rates: { base: 0.5, other: 0.01, penalty: 1500 } },
  { reason: "No Show", status: "no-show", rates: { base: 1, other: 0, penalty: 10000 } },
  { reason: "Other" },
];

export const accommodationStay: AccommodationStay = {
  guests: 1,
  nights: 1,
  checkInDate: "Nov 15, 2023",
  checkInTime: "3:00 PM",
  checkOutDate: "Nov 16, 2023",
  checkOutTime: "12:00 PM",
  roomType: "Standard King Room",
};

export const compensationClaimEstimate = "7-14 business days";