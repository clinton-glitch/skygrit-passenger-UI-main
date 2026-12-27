import type { BankDetails, Category, Channel, Doc, Message, Options, Profile, Quote, QuoteRequest, RequestView } from "../types/api";
import { CANCEL, cancelRequest, signIn } from "./connectors";
import type { Choice, SignIn } from "./connectors";
import { OPTION } from "./words";
import { download, endSession, getSession, http, saveSession } from "./http";

const send = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const at = (reference: string) => `/requests/${encodeURIComponent(reference)}`;

/* What the code page needs. extra and back come from the page that asked for the code. */
export interface ConfirmState { quote: Quote; flightNumber: string; reason?: string; count: number; extra?: [string, string][]; back?: string }

const OPEN = ["PENDING", "IN_PROGRESS", "REVIEW"];
/* A request can be cancelled for 48 hours, while the airline is still reviewing it. */
export const hoursToCancel = (r: RequestView) => (OPEN.includes(r.status) ? Math.max(0, Math.ceil((Date.parse(r.submittedAt) + 48 * 3_600_000 - Date.now()) / 3_600_000)) : 0);

/* What the passenger filled in, kept in memory until the code is confirmed. Bank details are never written to the browser's storage. */
export interface Draft { category: Category; reason: string; note: string; thirdParty: boolean; tickets: string[]; pay: "original" | "bank" | "voucher" | "miles"; bank: BankDetails; documents: File[]; proof: File[] }
const drafts = new Map<Category, Draft>();
export const newDraft = (category: Category, tickets: string[]): Draft => ({ category, reason: "", note: "", thirdParty: false, tickets, pay: category === "COMPENSATION" ? "voucher" : "original", bank: { accountNumber: "", accountName: "", bankCode: "" }, documents: [], proof: [] });
export const getDraft = (category: Category) => drafts.get(category);

export const api = {
  signIn: async (details: SignIn) => {
    saveSession(null);
    const r = await signIn(details);
    drafts.clear();
    saveSession({ token: r.accessToken, expiresAt: Date.parse(r.expiresAt), profile: r.passenger, flight: r.passenger.flights[0]?.flightNumber ?? "" });
  },
  signOut: async () => { await http("/auth/logout", send("POST")).catch(() => undefined); drafts.clear(); endSession(); },

  getOptions: () => { const flight = getSession()?.flight; return http<Options>(`/options${flight ? `?flightNumber=${encodeURIComponent(flight)}` : ""}`); },
  getRequests: async () => (await http<RequestView[]>("/requests")).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
  getRequest: (reference: string) => http<RequestView>(at(reference)),

  /* Prices the request and emails a code. Nothing is submitted until submit succeeds. */
  quote: async (draft: Draft, body: QuoteRequest & Choice) => { const q = await http<Quote>("/requests/quote", send("POST", body)); drafts.set(draft.category, draft); return q; },
  /* Asks for a flight or hotel the passenger picked. The choice goes to the airline as the request's note. */
  choose: async (category: Category, options: Options, note: string, selection: Choice["selection"], extra: [string, string][], back = OPTION[category].path): Promise<ConfirmState> => {
    const tickets = options.passengers.filter((p) => p.selectable).map((p) => p.ticketNumber), { flightNumber } = options.flight;
    const quote = await api.quote(newDraft(category, tickets), { category, flightNumber, tickets, note, ...(Object.values(selection ?? {}).some((id) => id.startsWith("sample-")) ? {} : { selection }) });
    return { quote, flightNumber, count: tickets.length, extra, back };
  },
  getQuote: (id: string) => http<Quote>(`/requests/quote/${id}`),
  resendCode: (id: string) => http<Quote>(`/requests/quote/${id}/resend`, send("POST")),
  submit: async (quote: Quote, otp: string) => {
    const draft = drafts.get(quote.category);
    const made = await http<RequestView>("/requests", send("POST", { quoteId: quote.quoteId, otp, ...(draft?.pay === "bank" ? { bankDetails: draft.bank } : {}) }));
    drafts.delete(quote.category);
    /* The request exists now, so a file that fails is reported but doesn't undo it. */
    const failed: string[] = [];
    for (const f of [...(draft?.proof ?? []), ...(draft?.documents ?? [])]) await api.addDocument(made.reference, f).catch(() => failed.push(f.name));
    return { reference: made.reference, failed };
  },

  getMessages: (reference: string) => http<Message[]>(`${at(reference)}/messages`),
  sendMessage: (reference: string, body: string) => http<Message>(`${at(reference)}/messages`, send("POST", { body })),
  cancel: cancelRequest,
  /* Whether the passenger has already asked to cancel. */
  cancelAsked: async (r: RequestView) => hoursToCancel(r) > 0 && (await api.getMessages(r.reference)).some((m) => m.sender === "PASSENGER" && m.body === CANCEL),
  getDocuments: (reference: string) => http<Doc[]>(`${at(reference)}/documents`),
  addDocument: (reference: string, file: File) => { const form = new FormData(); form.append("file", file); return http<Doc>(`${at(reference)}/documents`, { method: "POST", body: form }); },
  openDocument: async (reference: string, doc: Doc) => {
    const url = URL.createObjectURL(await download(`${at(reference)}/documents/${encodeURIComponent(doc.id)}`));
    const a = Object.assign(document.createElement("a"), { href: url, download: doc.fileName });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },

  savePreferences: async (optOutChannels: Channel[]) => {
    const profile = await http<Profile>("/me/preferences", send("PUT", { optOutChannels }));
    const s = getSession();
    if (s) saveSession({ ...s, profile });
  },
};
