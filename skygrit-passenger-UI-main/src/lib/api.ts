import type { BankDetails, Category, Channel, Doc, Message, Options, Profile, Quote, QuoteRequest, RequestView } from "../types/api";
import { download, endSession, getSession, http, saveSession } from "./http";

const send = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const at = (reference: string) => `/requests/${encodeURIComponent(reference)}`;

/* What the passenger filled in, kept in memory until the code is confirmed. Bank details are never written to the browser's storage. */
export interface Draft { category: Category; reason: string; note: string; thirdParty: boolean; tickets: string[]; useBank: boolean; bank: BankDetails; documents: File[]; proof: File[] }
const drafts = new Map<Category, Draft>();
export const getDraft = (category: Category) => drafts.get(category);

export const api = {
  signIn: async (details: { bookingReference: string; lastName: string; ticketNumber?: string; firstName?: string }) => {
    saveSession(null);
    const r = await http<{ accessToken: string; expiresAt: string; passenger: Profile }>("/auth/login", send("POST", details));
    drafts.clear();
    saveSession({ token: r.accessToken, expiresAt: Date.parse(r.expiresAt), profile: r.passenger, flight: r.passenger.flights[0]?.flightNumber ?? "" });
  },
  signOut: async () => { await http("/auth/logout", send("POST")).catch(() => undefined); drafts.clear(); endSession(); },

  getOptions: () => { const flight = getSession()?.flight; return http<Options>(`/options${flight ? `?flightNumber=${encodeURIComponent(flight)}` : ""}`); },
  getRequests: async () => (await http<RequestView[]>("/requests")).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
  getRequest: (reference: string) => http<RequestView>(at(reference)),

  /* Prices the request and emails a code. Nothing is submitted until submit succeeds. */
  quote: async (draft: Draft, body: QuoteRequest) => { const q = await http<Quote>("/requests/quote", send("POST", body)); drafts.set(draft.category, draft); return q; },
  getQuote: (id: string) => http<Quote>(`/requests/quote/${id}`),
  resendCode: (id: string) => http<Quote>(`/requests/quote/${id}/resend`, send("POST")),
  submit: async (quote: Quote, otp: string) => {
    const draft = drafts.get(quote.category);
    const made = await http<RequestView>("/requests", send("POST", { quoteId: quote.quoteId, otp, ...(draft?.useBank ? { bankDetails: draft.bank } : {}) }));
    drafts.delete(quote.category);
    /* The request exists now, so a file that fails is reported but doesn't undo it. */
    const failed: string[] = [];
    for (const f of [...(draft?.proof ?? []), ...(draft?.documents ?? [])]) await api.addDocument(made.reference, f).catch(() => failed.push(f.name));
    return { reference: made.reference, failed };
  },

  getMessages: (reference: string) => http<Message[]>(`${at(reference)}/messages`),
  sendMessage: (reference: string, body: string) => http<Message>(`${at(reference)}/messages`, send("POST", { body })),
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
