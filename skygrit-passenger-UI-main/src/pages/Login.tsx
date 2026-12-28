import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ErrorNote from "../components/Atoms/ErrorNote";
import { api } from "../lib/api";
import { brand } from "../lib/brand";
import { wake } from "../lib/http";
import type { ApiError } from "../lib/http";

/* A ticket number has 13 digits. The server stores it as 230-1234567890, so any other way of typing one is changed to that. */
const ticket = (typed: string) => { const n = typed.replace(/\D/g, ""); return n.length === 13 ? `${n.slice(0, 3)}-${n.slice(3)}` : ""; };

const field = "h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

export default function Login() {
  const navigate = useNavigate();
  const news = (useLocation().state as { news?: string } | null)?.news;
  const [number, setNumber] = useState("");
  const [lastName, setLastName] = useState("");
  const [pnr, setPnr] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState("");
  const [help, setHelp] = useState(false);
  useEffect(wake, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    const ticketNumber = ticket(number);
    if (!ticketNumber) { setFailed("A ticket number has 13 digits, for example 230-1234567890. You'll find it on your ticket or confirmation email."); return; }
    const bookingReference = pnr.replace(/\s/g, "").toUpperCase();
    setBusy(true); setFailed(""); setSlow(false);
    const timer = setTimeout(() => setSlow(true), 6000);
    try {
      await api.signIn({ ticketNumber, lastName: lastName.trim(), ...(bookingReference ? { bookingReference } : {}) });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const problem = err as ApiError;
      setFailed(problem.code === "97" ? "We couldn't find a disrupted booking with these details. Check them against your ticket, then try again." + (bookingReference ? "" : " Adding your PNR may help.") : problem.message);
      setBusy(false);
    }
    clearTimeout(timer);
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[34.6%_1fr]">
      <div className="flex flex-col items-center px-6 py-10">
        <div className="flex w-full max-w-[416px] flex-1 flex-col">
          <a href={brand.website} className="focus-ring inline-flex items-center gap-2 self-start font-medium text-brand-700 hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {brand.backTo}
          </a>

          <main className="my-auto py-12">
            <img src={brand.logo} alt={brand.name} className="mb-6 h-16 w-44 object-contain object-left" />
            <h1 className="text-[40px] leading-[46px] font-semibold text-[#263238]">Post-Booking Management Portal</h1>
            <p className="mt-3 text-slate-500">Access your booking information</p>
            {news && <p role="status" className="mt-6 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">{news}</p>}

            <form className="mt-8 flex flex-col gap-5" onSubmit={handleLogin}>
              <div>
                <label htmlFor="ticket" className="mb-2 block font-medium">Ticket Number *</label>
                <input id="ticket" className={field} type="text" inputMode="numeric" autoComplete="off" value={number} placeholder="e.g. 230-1234567890" required onChange={(e) => setNumber(e.target.value)} />
              </div>
              <div>
                <label htmlFor="lastname" className="mb-2 block font-medium">Last Name *</label>
                <input id="lastname" className={field} type="text" autoComplete="family-name" value={lastName} placeholder="Enter last name" required onChange={(e) => setLastName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="pnr" className="mb-2 block font-medium">PNR <span className="font-normal text-slate-500">(optional)</span></label>
                <input id="pnr" className={field} type="text" autoComplete="off" autoCapitalize="characters" maxLength={12} value={pnr} placeholder="Enter PNR" onChange={(e) => setPnr(e.target.value)} />
              </div>
              <ErrorNote>{failed}</ErrorNote>
              {busy && slow && <p role="status" className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">The airline's system is starting up. Please keep this page open. You'll be signed in as soon as it's ready, usually within a few minutes.</p>}
              <button type="submit" disabled={busy} className="disabled:opacity-60 focus-ring h-14 w-full rounded-lg bg-brand-700 text-base font-medium text-white transition-colors hover:bg-brand-800">
                {busy ? "Finding your booking..." : "Access Booking"}
              </button>
              <button type="button" aria-expanded={help} onClick={() => setHelp(!help)} className="focus-ring self-center text-sm text-slate-500 hover:underline">Need help? Contact our support team</button>
              {help && <p className="text-center text-sm text-slate-700">Please call or email {brand.name} using the contact details on your ticket.</p>}
            </form>
          </main>

          <footer className="text-center text-xs leading-5 text-slate-500">
            You acknowledge that you read, and agree to our<br />
            <span className="font-medium text-slate-700">Terms of Service</span> and our <span className="font-medium text-slate-700">Privacy Policy</span>
          </footer>
        </div>
      </div>

      <div className="relative m-4 hidden overflow-hidden rounded-2xl bg-[#030e20] lg:block">
        <img src={brand.photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-[#030e20]/90 to-transparent" />
        <p className="absolute bottom-12 left-12 max-w-xl text-[40px] leading-[46px] font-medium text-white">Rebook, claim a refund or track your request in one place</p>
      </div>
    </div>
  );
}
