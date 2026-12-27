import { useState } from "react";
import ErrorNote from "./Atoms/ErrorNote";
import { api } from "../lib/api";
import { getSession } from "../lib/http";
import type { Channel } from "../types/api";

const CHANNELS: [Channel, string][] = [["EMAIL", "Email"], ["SMS", "SMS"], ["WHATSAPP", "WhatsApp"]];

/* Offers and promotions only. Messages about the trip are always sent. */
export default function MessagePreferences() {
  const [off, setOff] = useState<Channel[]>(getSession()?.profile.optOutChannels ?? []);
  const [busy, setBusy] = useState(false);
  const [news, setNews] = useState("");
  const [failed, setFailed] = useState("");
  async function toggle(channel: Channel) {
    const before = off, next = off.includes(channel) ? off.filter((c) => c !== channel) : [...off, channel];
    setOff(next); setBusy(true); setNews(""); setFailed("");
    try { await api.savePreferences(next); setNews("Saved."); } catch (e) { setOff(before); setFailed((e as Error).message); }
    setBusy(false);
  }
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="text-base font-bold">Offers and Promotions</h2>
      <p className="mt-1 text-sm text-slate-500">Choose how we can send you offers. We always send messages about your trip and your requests.</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2">
        {CHANNELS.map(([c, name]) => <label key={c} className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium"><input type="checkbox" disabled={busy} checked={!off.includes(c)} onChange={() => toggle(c)} className="h-5 w-5 accent-brand-700" />{name}</label>)}
        <span role="status" className="text-sm text-emerald-700">{news}</span>
      </div>
      <div className="mt-2 empty:hidden"><ErrorNote>{failed}</ErrorNote></div>
    </section>
  );
}
