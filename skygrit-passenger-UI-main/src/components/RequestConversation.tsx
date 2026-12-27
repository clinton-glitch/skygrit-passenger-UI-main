import { useState } from "react";
import type { FormEvent } from "react";
import { FileText, SendHorizontal } from "lucide-react";
import ErrorNote from "./Atoms/ErrorNote";
import FileDrop from "./FileDrop";
import { api } from "../lib/api";
import { brand } from "../lib/brand";
import { useLoad } from "../lib/useLoad";
import { fileSize, when } from "../lib/words";
import type { Doc } from "../types/api";

const LONGEST = 2000;
const box = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8";

/* Messages with the airline, and the documents sent with a request. */
export default function RequestConversation({ id, open }: { id: string; open: boolean }) {
  const { data, error, reload } = useLoad(async () => { const [messages, documents] = await Promise.all([api.getMessages(id), api.getDocuments(id)]); return { messages, documents }; }, 60_000);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return setFailed("Write a message first.");
    setSending(true); setFailed("");
    try { await api.sendMessage(id, text.trim()); setText(""); await reload(); }
    catch (err) { setFailed((err as Error).message); }
    setSending(false);
  }

  async function upload(files: File[]) {
    setUploading(true); setUploadFailed("");
    /* One at a time, so a file that fails doesn't lose the others. */
    const problems: string[] = [];
    for (const f of files) try { await api.addDocument(id, f); } catch (err) { problems.push(`${f.name}: ${(err as Error).message}`); }
    await reload();
    setUploadFailed(problems.join(" "));
    setUploading(false);
  }

  async function openDocument(d: Doc) {
    setUploadFailed("");
    try { await api.openDocument(id, d); } catch (err) { setUploadFailed((err as Error).message); }
  }

  if (!data) return (
    <div className={box} aria-busy={!error}>
      {error ? <><ErrorNote>{error}</ErrorNote><button type="button" onClick={reload} className="focus-ring mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Try again</button></> : <p role="status" className="text-slate-500">Loading your messages...</p>}
    </div>
  );

  return (
    <>
      <section aria-labelledby="messages-title" className={box}>
        <h2 id="messages-title" className="border-b border-slate-100 pb-5 text-lg font-bold">Messages with {brand.name}</h2>
        {data.messages.length === 0
          ? <p className="mt-6 text-slate-500">No messages yet. If you have a question about this request, write to us below.</p>
          : <ol className="mt-6 space-y-4">{data.messages.map((m) => (
              <li key={m.id} className={`flex ${m.sender === "PASSENGER" ? "justify-end" : ""}`}>
                <div className={`max-w-[85%] rounded-xl px-4 py-3 ${m.sender === "PASSENGER" ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-900"}`}>
                  <p className="text-sm font-semibold">{m.sender === "PASSENGER" ? "You" : "Airline support"}</p>
                  <p className="mt-1 leading-6 break-words whitespace-pre-line">{m.body}</p>
                  <p className={`mt-1.5 text-xs ${m.sender === "PASSENGER" ? "text-white/80" : "text-slate-500"}`}>{when(m.sentAt)}</p>
                </div>
              </li>))}</ol>}
        <form onSubmit={send} noValidate className="mt-6">
          <label htmlFor="message" className="block text-sm font-semibold text-slate-900">Your message</label>
          <textarea id="message" rows={3} maxLength={LONGEST} value={text} onChange={(e) => setText(e.target.value)} className="focus-ring mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900" />
          <div className="mt-1 mb-3 empty:hidden"><ErrorNote>{failed}</ErrorNote></div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500">{text.length > LONGEST - 200 ? `${LONGEST - text.length} characters left` : "We'll email you when we reply."}</p>
            <button type="submit" disabled={sending} className="focus-ring inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-brand-700 px-5 whitespace-nowrap text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"><SendHorizontal className="h-4 w-4" aria-hidden="true" />{sending ? "Sending..." : "Send message"}</button>
          </div>
        </form>
      </section>

      <section aria-labelledby="documents-title" className={box}>
        <h2 id="documents-title" className="border-b border-slate-100 pb-5 text-lg font-bold">Documents</h2>
        {data.documents.length === 0
          ? <p className="mt-6 text-slate-500">{open ? "No documents yet. Add anything that supports your request, such as a receipt or boarding pass." : "No documents were sent with this request."}</p>
          : <ul className="mt-6 space-y-2">{data.documents.map((d) => <li key={d.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm"><FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-800" title={d.fileName}>{d.fileName}</span><span className="text-xs text-slate-500">{fileSize(d.sizeBytes)}, added by {d.uploadedBy === "STAFF" ? "the airline" : "you"} on {when(d.uploadedAt)}</span></span><button type="button" onClick={() => openDocument(d)} className="focus-ring min-h-9 shrink-0 font-semibold text-brand-700 hover:underline" aria-label={`Download ${d.fileName}`}>Download</button></li>)}</ul>}
        {open && <div className="mt-5" aria-busy={uploading}>
          <FileDrop multiple label="Add documents" hint="PDF, JPG or PNG, up to 5 MB each and 10 in total" files={[]} onChange={upload} />
          {uploading && <p role="status" className="mt-3 text-sm text-slate-500">Uploading...</p>}
          <div className="mt-3 empty:hidden"><ErrorNote>{uploadFailed}</ErrorNote></div>
        </div>}
      </section>
    </>
  );
}
