import { BedDouble, Banknote, Calendar, RefreshCw, Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Category, DisruptionType, Status } from "../types/api";
import { getSession } from "./http";

/* The names in the "Skygrit Standard States" document, where Approved means it has been paid or arranged.
   So the server's APPROVED (agreed, not done yet) is still In Progress here, and SUCCESSFUL is Approved. */
export const STATUS: Record<Status, string> = { PENDING: "Pending", IN_PROGRESS: "In Progress", REVIEW: "Review", APPROVED: "In Progress", PROCESSING: "In Progress", SUCCESSFUL: "Approved", FAILED: "Declined", DECLINED: "Declined", CANCELLED: "Cancelled" };
/* How long a refund takes. Keep it the same as Refund Timeline in the control panel's policies: the server doesn't send that to passengers yet. */
export const REFUND_TIME = "14 working days";
export const DISRUPTION: Record<DisruptionType, string> = { CANCELLATION: "Flight Cancelled", DELAY: "Flight Delayed", SCHEDULE_CHANGE: "Schedule Changed", MISSED_CONNECTION: "Missed Connection", DENIED_BOARDING: "Denied Boarding" };

interface Words { path: string; icon: LucideIcon; title: string; text: string; name: string; button: string; note: string; noteHint: string }
export const OPTION: Record<Category, Words> = {
  REPROTECTION: { path: "/alternative-flight", icon: RefreshCw, title: "Accept Alternative Flight", text: "Check out the alternative flight we've found for you.", name: "Alternative Flight", button: "View & Accept", note: "Anything the airline should know? (optional)", noteHint: "For example, that you need to travel with someone on another booking" },
  REBOOKING: { path: "/rebook", icon: Calendar, title: "Rebook Flight", text: "Select a new flight that better suits your travel plans.", name: "Rebooking", button: "Browse Flights", note: "When would you like to travel? *", noteHint: "Give the dates and times that suit you" },
  REFUND: { path: "/refund", icon: Banknote, title: "Request Refund", text: "Tell us why you want a refund. We'll check it and show what you can get.", name: "Refund Request", button: "Initiate Refund", note: "Message to Refund Team (optional)", noteHint: "Add anything that may help us process your refund" },
  ACCOMMODATION: { path: "/accommodation", icon: BedDouble, title: "Request Accommodation", text: "Choose a hotel near the airport.", name: "Accommodation", button: "Request Hotel", note: "What do you need? (optional)", noteHint: "For example, the number of nights, or a room that's easy to reach with a wheelchair" },
  COMPENSATION: { path: "/compensation", icon: Scale, title: "Claim Compensation", text: "Tell us why you're claiming. We'll check if you're eligible and show what you can get.", name: "Compensation Claim", button: "Claim Compensation", note: "Message to the airline (optional)", noteHint: "Add anything that supports your claim" },
};

/* Places we can name. Any other airport shows its code only. */
const CITY: Record<string, string> = { KGL: "Kigali", NBO: "Nairobi", LOS: "Lagos", ABV: "Abuja", ACC: "Accra", EBB: "Entebbe", LHR: "London", DXB: "Dubai", JNB: "Johannesburg", CPT: "Cape Town", ADD: "Addis Ababa", DOH: "Doha", CDG: "Paris", BRU: "Brussels", DAR: "Dar es Salaam", JRO: "Kilimanjaro", BJM: "Bujumbura", LUN: "Lusaka", HRE: "Harare", LBV: "Libreville", DLA: "Douala", BZV: "Brazzaville", FIH: "Kinshasa", MBA: "Mombasa", JUB: "Juba", BGF: "Bangui", COO: "Cotonou", ABJ: "Abidjan", DKR: "Dakar", BOM: "Mumbai", CAN: "Guangzhou", TLV: "Tel Aviv", JFK: "New York", ZNZ: "Zanzibar", KME: "Kamembe", GOM: "Goma" };
export const city = (code: string) => CITY[code] ?? "";
/* "PREMIUM_ECONOMY" becomes "Premium Economy". */
export const plain = (code?: string | null) => (code ?? "").toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/* Times are shown on the airline's clock, and say so. */
export const zone = () => getSession()?.profile.airline.timezone ?? "UTC";
export const zoneName = () => `${zone().split("/").pop()!.replace(/_/g, " ")} time`;
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: iso.length > 10 ? zone() : "UTC" });
export const clockTime = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone() });
export const when = (iso: string) => `${day(iso)}, ${clockTime(iso)}`;

export function money(minor: number, currency?: string | null) {
  const f = new Intl.NumberFormat("en-US", { style: "currency", currency: currency || getSession()?.profile.airline.defaultCurrency || "NGN", currencyDisplay: "narrowSymbol" });
  return f.format(minor / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2)).replace(/\.00$/, "");
}
export const fileSize = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
