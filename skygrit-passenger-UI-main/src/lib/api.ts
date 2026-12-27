import {
  accommodationStay,
  activeRequests,
  booking,
  causeText,
  compensationClaimEstimate,
  compensationOptions,
  compensationRules,
  coveredCauses,
  currentUser,
  disruptionCause,
  farePaid,
  hotels,
  passengers,
  proposedFlight,
  rebookOptions,
  refundRules,
  requestConversations,
  ticketStatus,
  voucherBonus,
} from "../mockData/DashboardData";
import type {
  CodeTicket,
  Conversation,
  PassengerAction,
  RefundPayload,
  ClaimSelection,
  CompensationCheck,
  CompensationSubmissionResult,
  HotelBookingResult,
  RefundCheck,
  RefundSubmissionResult,
  RequestDetail,
} from "../types/dashboardTypes";

const delay = <T,>(value: T, ms = 350): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

const code = (length: number) => Math.random().toString(36).slice(2, 2 + length).toUpperCase();

/* Requests made in this visit. They reset when the page is refreshed. */
let requests: RequestDetail[] = [...activeRequests];

function addRequest(request: Pick<RequestDetail, "type" | "subtitle" | "referenceId"> & Partial<RequestDetail>) {
  const now = new Date();
  requests = [
    {
      id: request.referenceId,
      dateSubmitted: now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      timeSubmitted: now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      status: "Pending",
      cancellable: true,
      amount: 0,
      email: currentUser.email,
      cancelWindow: "2 days",
      steps: [
        { label: "Submitted", status: "done", timestamp: now.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) },
        { label: "In Review", status: "pending" },
        { label: "Approved", status: "pending" },
        { label: request.type === "Refund" ? "Refund Issued" : "Completed", status: "pending" },
      ],
      ...request,
    },
    ...requests,
  ];
}

const stamp = () => new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const asDocument = (f: { name: string; size: string }) => ({ id: code(8), name: f.name, size: f.size, addedAt: stamp() });
const conversations: Record<string, Conversation> = structuredClone(requestConversations);
const conversation = (id: string) => (conversations[id] ??= { messages: [], documents: [] });

/* Emailed codes. A code lasts 10 minutes, allows 5 tries and can be sent 5 times, a minute apart. */
const MINUTE = 60_000;
interface Pending { action: PassengerAction; ticket: CodeTicket; tries: number; sends: number }
const pending: Record<string, Pending> = {};
const newTicket = (id: string): CodeTicket => {
  const [name, host] = currentUser.email.split("@");
  return { id, sentTo: `${name[0]}${"*".repeat(Math.max(3, name.length - 1))}@${host}`, expiresAt: Date.now() + 10 * MINUTE, resendAt: Date.now() + MINUTE };
};
const waiting = (id: string) => {
  const found = pending[id];
  if (!found) throw new Error("We can't find this code any more, because the page was refreshed or the code was already used. Go back and send your request again.");
  return found;
};

/* Checks a refund reason against the airline's records and the refund rules, and works out what the passenger can get. */
function checkReason(reason: string): RefundCheck {
  const rule = refundRules.find((r) => r.reason === reason);
  if (!rule) throw new Error("Please choose a reason for your refund.");
  const { rates, status } = rule;
  if (status && status !== ticketStatus) {
    const match = refundRules.find((r) => r.status === ticketStatus);
    return { reason, outcome: "not-eligible", title: "Not eligible for this reason", message: `This doesn't match our records for flight ${booking.originalFlight.flightNumber}.${match ? ` Choose "${match.reason}" to see your refund.` : ""}`, subtitle: "Not Eligible", needsMessage: false, methods: [], breakdown: [] };
  }
  const breakdown: RefundCheck["breakdown"] = rates ? farePaid.map((f, i) => ({ label: f.label, paid: f.amount, amount: Math.round(f.amount * (i ? rates.other : rates.base)) })) : [];
  if (rates?.penalty) breakdown.push({ label: "Penalty Fee", paid: null, amount: -rates.penalty });
  const amount = rates ? Math.max(0, breakdown.reduce((sum, row) => sum + row.amount, 0)) : null;
  const found = amount === null
    ? { outcome: "review" as const, title: "Our team needs to review this request", message: "Tell us what happened in the message box below. We will confirm your refund amount by email after the review.", subtitle: "Refund Under Review" }
    : amount === farePaid.reduce((sum, f) => sum + f.amount, 0)
      ? { outcome: "full" as const, title: "Eligible for a full refund", message: "This reason qualifies for the full price of your ticket.", subtitle: "Full Ticket Refund" }
      : { outcome: "partial" as const, title: "Eligible for a partial refund", message: "This reason covers part of your ticket price. The breakdown below shows how we worked it out.", subtitle: "Partial Ticket Refund" };
  return {
    reason,
    ...found,
    needsMessage: amount === null,
    breakdown,
    methods: [
      { id: "original", title: "Original Payment Method", description: "Receive your refund to your Visa ending in 4242. Processing typically takes 5-7 business days depending on your bank.", amount },
      { id: "voucher", title: "Skygrit Travel Voucher", description: "Receive travel credits instantly via email. Valid for 12 months for any future Skygrit flight booking.", amount: amount === null ? null : Math.round(amount * (1 + voucherBonus)), bonusLabel: `+${voucherBonus * 100}% Bonus` },
    ],
  };
}

/* Checks a compensation reason against the airline's records and the compensation rules. */
function checkCompensation(reason: string): CompensationCheck {
  const rule = compensationRules.find((r) => r.reason === reason);
  if (!rule) throw new Error("Please choose a reason for your claim.");
  const flight = booking.originalFlight.flightNumber;
  if (!rule.status) {
    return {
      outcome: "review", title: "Our team needs to review this claim", needsMessage: true,
      message: "Tell us what happened below. We will confirm if you are eligible, and the value, by email after the review.",
      options: compensationOptions.map((o) => o.icon === "voucher"
        ? { ...o, description: "Travel credit towards your next flight. Valid for 12 months. The value is set after review." }
        : { ...o, title: "SkyMiles", description: "Bonus miles for your frequent flyer account. The number of miles is set after review." }),
    };
  }
  const none = { outcome: "not-eligible" as const, title: "Not eligible for this reason", needsMessage: false, options: [] };
  if (rule.status !== ticketStatus) {
    const match = compensationRules.find((r) => r.status === ticketStatus);
    return { ...none, message: `This doesn't match our records for flight ${flight}.${match ? ` Choose "${match.reason}" to check that instead.` : ""}` };
  }
  if (!coveredCauses.includes(disruptionCause)) {
    return { ...none, title: "Not eligible for compensation", message: `Flight ${flight} was disrupted by ${causeText[disruptionCause]}, which is outside the airline's control. You can still ask for a refund or a new flight.` };
  }
  return { outcome: "eligible", title: "You are eligible for compensation", message: `Our records show flight ${flight} was disrupted by ${causeText[disruptionCause]}. Choose how you want to be compensated below.`, needsMessage: false, options: compensationOptions };
}

export const api = {
  getCurrentUser: () => delay(currentUser),
  getBooking: () => delay(booking),
  getProposedFlight: () => delay(proposedFlight),
  getRebookOptions: () => delay(rebookOptions),
  getHotels: () => delay(hotels),
  getStay: () => delay(accommodationStay),
  getPassengers: () => delay(passengers),
  getCompensationReasons: () => delay(compensationRules.map((r) => r.reason)),
  checkCompensationReason: async (reason: string) => delay(checkCompensation(reason), 900),
  getRefundReasons: () => delay(refundRules.map((r) => r.reason)),
  checkRefundReason: async (reason: string) => delay(checkReason(reason), 900),
  getActiveRequests: () => delay(requests),

  acceptProposedFlight: (flightId: string) => delay({ success: true, flightId }, 500),
  selectRebookFlight: (flightId: string) => delay({ success: true, flightId }, 500),

  selectHotel: (hotelId: string) => {
    const hotel = hotels.find((h) => h.id === hotelId) ?? hotels[0];
    const result: HotelBookingResult = {
      bookingReference: `HTL-${code(5)}`,
      hotel,
      checkIn: `${accommodationStay.checkInDate} \u2022 ${accommodationStay.checkInTime}`,
      checkOut: `${accommodationStay.checkOutDate} \u2022 ${accommodationStay.checkOutTime}`,
      guests: accommodationStay.guests,
      roomType: accommodationStay.roomType,
      instructions: [
        "A complimentary 24/7 shuttle bus is available from Terminal 4, Arrivals Level.",
        "Please present this booking reference and a valid ID at the hotel reception.",
        "Room charges and applicable taxes are covered by Skygrit. You may be asked to provide a credit card for incidental charges (e.g., mini-bar, room service).",
      ],
    };
    return delay({ success: true, result }, 500);
  },

  submitRefundRequest: async (payload: RefundPayload) => {
    const check = checkReason(payload.reason);
    if (check.outcome === "not-eligible") throw new Error("You are not eligible for a refund for this reason.");
    const method = check.methods.find((m) => m.id === payload.method) ?? check.methods[0];
    const trackingId = `REF-${code(5)}`;
    const result: RefundSubmissionResult = { id: trackingId, trackingId, method: method.id, methodLabel: method.title, amount: method.amount, email: payload.email };
    addRequest({
      type: "Refund",
      subtitle: check.subtitle,
      referenceId: trackingId,
      amount: method.amount ?? 0,
      email: payload.email,
      reason: payload.reason,
      methodLabel: method.id === "original" ? "Original Payment (Visa **4242)" : method.title,
      processing: "5-7 Business Days",
    });
    conversations[trackingId] = { messages: [], documents: [...(payload.proof && payload.payer === "third-party" ? [payload.proof] : []), ...(payload.documents ?? [])].map(asDocument) };
    return delay({ success: true, result }, 600);
  },

  submitCompensationClaim: async (payload: ClaimSelection) => {
    const check = checkCompensation(payload.reason);
    if (check.outcome === "not-eligible") throw new Error("You are not eligible for compensation for this reason.");
    const option = check.options.find((o) => o.id === payload.optionId) ?? check.options[0];
    const trackingId = `CLM-${Math.floor(Math.random() * 9000 + 1000)}-${code(3)}`;
    const result: CompensationSubmissionResult = { trackingId, estimatedProcessingTime: compensationClaimEstimate };
    addRequest({ type: "Compensation", subtitle: option.title, referenceId: trackingId, reason: payload.reason, methodLabel: option.title, processing: compensationClaimEstimate });
    return delay({ success: true, result }, 600);
  },

  /* Emails a code for an action. Nothing is submitted until confirmCode succeeds. */
  requestCode: async (action: PassengerAction): Promise<CodeTicket> => {
    if (action.type === "refund" && checkReason(action.payload.reason).outcome === "not-eligible") throw new Error("You are not eligible for a refund for this reason.");
    const id = code(8);
    pending[id] = { action, ticket: newTicket(id), tries: 0, sends: 1 };
    return delay(pending[id].ticket, 600);
  },

  resendCode: async (id: string): Promise<CodeTicket> => {
    await delay(null, 500);
    const found = waiting(id);
    if (found.sends >= 5) throw new Error("We've sent this code 5 times. Go back and send your request again, or contact the airline.");
    found.sends += 1; found.tries = 0; found.ticket = newTicket(id);
    return found.ticket;
  },

  /* Without a backend there is no real email, so any 6 digits work. 000000 shows what a wrong code looks like. */
  confirmCode: async (id: string, digits: string): Promise<{ to: string; state?: unknown }> => {
    await delay(null, 500);
    const { action, ticket, ...found } = waiting(id);
    if (Date.now() > ticket.expiresAt) throw new Error("This code has expired. Send a new one to continue.");
    if (found.tries >= 5) throw new Error("There were too many wrong codes. Send a new one to continue.");
    if (digits === "000000") {
      pending[id].tries += 1;
      const left = 5 - pending[id].tries;
      throw new Error(left ? `That code isn't right. Check the email and try again. ${left} ${left === 1 ? "try" : "tries"} left.` : "There were too many wrong codes. Send a new one to continue.");
    }
    const next = await run(action);
    delete pending[id];
    return next;
  },

  getConversation: (id: string) => delay(structuredClone(conversation(id))),
  sendMessage: (id: string, body: string) => {
    conversation(id).messages.push({ id: code(8), from: "passenger", body, sentAt: stamp() });
    return delay({ success: true }, 400);
  },
  addDocuments: async (id: string, files: { name: string; size: string }[]) => {
    const { documents } = conversation(id);
    if (documents.length + files.length > 10) throw new Error(`A request can have 10 documents. You can add ${10 - documents.length} more.`);
    documents.push(...files.map(asDocument));
    return delay({ success: true }, 600);
  },

  cancelRequest: (requestId: string) => {
    requests = requests.filter((r) => r.id !== requestId);
    return delay({ success: true, requestId }, 400);
  },
};

/* Carries out a confirmed action, and says which page comes next. */
async function run(action: PassengerAction): Promise<{ to: string; state?: unknown }> {
  switch (action.type) {
    case "refund": return { to: "/refund/submitted", state: { result: (await api.submitRefundRequest(action.payload)).result } };
    case "compensation": return { to: "/compensation/submitted", state: { result: (await api.submitCompensationClaim(action.payload)).result } };
    case "alternative-flight": await api.acceptProposedFlight(action.flightId); return { to: "/alternative-flight/confirmed" };
    case "rebook": await api.selectRebookFlight(action.flightId); return { to: `/rebook/${action.flightId}/confirmed` };
    case "hotel": return { to: "/accommodation/confirmed", state: { result: (await api.selectHotel(action.hotelId)).result } };
  }
}
