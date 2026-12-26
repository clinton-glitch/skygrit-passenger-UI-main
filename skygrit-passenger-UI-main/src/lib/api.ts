import {
  accommodationStay,
  activeRequests,
  booking,
  compensationClaimEstimate,
  compensationOptions,
  currentUser,
  hotels,
  passengers,
  proposedFlight,
  rebookOptions,
  refundMethodOptions,
} from "../mockData/DashboardData";
import type {
  CompensationSubmissionResult,
  HotelBookingResult,
  RefundMethodId,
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

export const api = {
  getCurrentUser: () => delay(currentUser),
  getBooking: () => delay(booking),
  getProposedFlight: () => delay(proposedFlight),
  getRebookOptions: () => delay(rebookOptions),
  getHotels: () => delay(hotels),
  getStay: () => delay(accommodationStay),
  getPassengers: () => delay(passengers),
  getCompensationOptions: () => delay(compensationOptions),
  getRefundMethodOptions: () => delay(refundMethodOptions),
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

  submitRefundRequest: (payload: {
    method: RefundMethodId;
    email: string;
    reason: string;
    payer: "passenger" | "third-party";
    message?: string;
    proof?: { name: string; size: string };
    documents?: { name: string; size: string }[];
  }) => {
    const method = refundMethodOptions.find((m) => m.id === payload.method) ?? refundMethodOptions[0];
    const trackingId = `REF-${code(5)}`;
    const result: RefundSubmissionResult = { id: trackingId, trackingId, method: method.id, methodLabel: method.title, amount: method.amount, email: payload.email };
    addRequest({
      type: "Refund",
      subtitle: "Full Ticket Refund",
      referenceId: trackingId,
      amount: method.amount,
      email: payload.email,
      reason: payload.reason,
      methodLabel: method.id === "original" ? "Original Payment (Visa **4242)" : method.title,
      processing: "5-7 Business Days",
    });
    return delay({ success: true, result }, 600);
  },

  submitCompensationClaim: (payload: { passengerIds: string[]; reason: string; optionId: string }) => {
    const option = compensationOptions.find((o) => o.id === payload.optionId) ?? compensationOptions[0];
    const trackingId = `CLM-${Math.floor(Math.random() * 9000 + 1000)}-${code(3)}`;
    const result: CompensationSubmissionResult = { trackingId, estimatedProcessingTime: compensationClaimEstimate };
    addRequest({ type: "Compensation", subtitle: option.title, referenceId: trackingId, reason: payload.reason, methodLabel: option.title, processing: compensationClaimEstimate });
    return delay({ success: true, result }, 600);
  },

  cancelRequest: (requestId: string) => {
    requests = requests.filter((r) => r.id !== requestId);
    return delay({ success: true, requestId }, 400);
  },
};
