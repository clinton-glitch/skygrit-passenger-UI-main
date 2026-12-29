import { Navigate, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Clock } from "lucide-react";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import EmptyPage from "../components/Atoms/EmptyPage";
import LoadingState from "../components/Atoms/LoadingState";
import StatusBadge, { statusToTone } from "../components/Atoms/StatusBadge";
import StatusBanner from "../components/Atoms/StatusBanner";
import RequestConversation from "../components/RequestConversation";
import StatusStepper from "../components/StatusStepper";
import type { Step } from "../components/StatusStepper";
import CancelRequest from "../components/CancelRequest";
import { api, hoursToCancel } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { OPTION, REFUND_TIME, STATUS, day, money, plain, when } from "../lib/words";
import type { Category, Fulfilment, RequestView, Status } from "../types/api";

const box = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8";
const NEXT: Record<Status, string> = {
  PENDING: "The airline has received your request and will review it.",
  IN_PROGRESS: "The airline is reviewing your request.",
  REVIEW: "The airline is taking a closer look at your request.",
  APPROVED: "Your request passed the checks and is being arranged.",
  PROCESSING: "Your request is being arranged.",
  SUCCESSFUL: "Your request is approved and complete.",
  FAILED: "The airline couldn't complete this request.",
  DECLINED: "The airline declined this request.",
  CANCELLED: "This request was cancelled.",
};

/* Four steps, dated from the request's history. */
function steps(r: RequestView): Step[] {
  const at = (...s: Status[]) => { const h = r.history?.find((x) => s.includes(x.status)); return h && when(h.at); };
  const done = (label: string, ...s: Status[]): Step => ({ label, status: "done", timestamp: at(...s) ?? " " });
  const stage = { PENDING: 0, IN_PROGRESS: 1, REVIEW: 1, APPROVED: 2, PROCESSING: 3, SUCCESSFUL: 4, FAILED: 4, DECLINED: 2, CANCELLED: 2 }[r.status];
  const list: Step[] = [{ label: "Submitted", status: "done", timestamp: when(r.submittedAt) }];
  list.push(stage > 1 ? done("Review", "REVIEW", "IN_PROGRESS") : { label: "Review", status: stage ? "current" : "pending", timestamp: at("REVIEW", "IN_PROGRESS") });
  if (r.status === "DECLINED" || r.status === "CANCELLED") return [...list, done(STATUS[r.status], r.status)];
  list.push(stage === 4 ? done("In Progress", "APPROVED", "PROCESSING") : { label: "In Progress", status: stage > 1 ? "current" : "pending", timestamp: at("APPROVED", "PROCESSING") });
  list.push(stage === 4 ? done(STATUS[r.status], r.status) : { label: "Approved", status: "pending" });
  return list;
}

/* What the airline arranged, leaving out anything it didn't fill in. */
function arranged(f: Fulfilment, currency: string | null): [string, string][] {
  const { flight: x, accommodation: h, compensation: c } = f;
  const rows: [string, string | null | undefined | false][] = [
    ...(x ? [["Airline", x.airlineName], ["Flight", x.flightNumber], ["Departs", x.departureAt && `${x.departureAirport ?? ""}${x.departureTerminal ? `, Terminal ${x.departureTerminal}` : ""}, ${when(x.departureAt)}`], ["Arrives", x.arrivalAt && `${x.arrivalAirport ?? ""}${x.arrivalTerminal ? `, Terminal ${x.arrivalTerminal}` : ""}, ${when(x.arrivalAt)}`], ["Cabin", plain(x.cabinType)], ["Seat", x.seatNumber], ["Baggage", x.baggageAllowance], ["New PNR", x.pnr], ["New Ticket Number", x.ticketNumber]] as typeof rows : []),
    ...(h ? [["Hotel", h.hotelName], ["Address", h.hotelAddress], ["Phone", h.hotelPhone], ["Check-in", h.checkIn && day(h.checkIn)], ["Check-out", h.checkOut && day(h.checkOut)], ["Room", h.roomType && `${h.rooms ?? 1} ${plain(h.roomType)}`], ["Meals", h.meals?.map(plain).join(", ")], ["Airport Transfer", h.airportTransfer && `Included${h.pickupLocation ? `, from ${h.pickupLocation}` : ""}`]] as typeof rows : []),
    ...(c ? [["Compensation", plain(c.type)], ["Value", c.valueMinor ? money(c.valueMinor, currency) : c.milesAwarded ? `${c.milesAwarded.toLocaleString("en-US")} miles` : ""], ["Voucher Code", c.voucherCode], ["Voucher Expires", c.voucherExpiry && day(c.voucherExpiry)]] as typeof rows : []),
    ["Paid By", plain(f.paymentMethod)],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}

export default function RequestStatusPage() {
  const { reference = "" } = useParams();
  return <Details key={reference} reference={reference} />;
}

function Details({ reference }: { reference: string }) {
  const just = useLocation().state as { sent?: boolean; files?: string[] } | null;
  const { data, error, reload } = useLoad(async () => { const r = await api.getRequest(reference); return { r, asked: await api.cancelAsked(r).catch(() => false) }; }, 60_000);
  if (!data) return <PageContainer><LoadingState label="Loading your request..." error={error} onRetry={reload} /></PageContainer>;

  const { r, asked } = data;
  const label = STATUS[r.status];
  const hours = hoursToCancel(r);
  const got = r.fulfilment ? arranged(r.fulfilment, r.currency) : [];
  const facts = (rows: [string, string][]) => <dl className="mt-6 grid gap-x-6 gap-y-7 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-sm text-slate-500">{k}</dt><dd className="mt-1.5 font-semibold break-words">{v}</dd></div>)}</dl>;

  return (
    <PageContainer>
      <div className="space-y-6">
        <BackLink />
        {just?.sent && r.status === "PENDING" && <div role="status" className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><div><p className="font-semibold">We've received your request</p><p className="mt-1 text-sm">Your reference is <strong>{r.reference}</strong>. We'll email you when something changes.</p></div></div>}
        {!!just?.files?.length && <StatusBanner tone="warning" title="Some files weren't added" message={`Your request was sent, but these files didn't upload: ${just.files.join(", ")}. Please add them again under Documents.`} />}
        <div><h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{OPTION[r.category].name} Status</h1><p className="mt-2 text-base text-slate-500">Track the progress of your request for flight {r.flightNumber}.</p></div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-100 pb-7">
            <dl className="grid flex-1 gap-6 sm:grid-cols-3">{[["Request ID", r.reference], ["Request Type", OPTION[r.category].name], ["Date Submitted", day(r.submittedAt)]].map(([k, v]) => <div key={k}><dt className="text-sm uppercase text-slate-500">{k}</dt><dd className="mt-1.5 text-lg font-bold">{v}</dd></div>)}</dl>
            <span role="status"><StatusBadge label={label} tone={statusToTone(label)} solid /></span>
          </div>
          <div className="overflow-x-auto pt-8"><div className="min-w-[440px]"><StatusStepper steps={steps(r)} /></div></div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0 space-y-6">
            {got.length > 0 && <section className={box}><h2 className="border-b border-slate-100 pb-5 text-lg font-bold">What Was Arranged</h2>{facts(got)}</section>}
            <section className={box}><h2 className="border-b border-slate-100 pb-5 text-lg font-bold">Request Details</h2>
              {facts([["Flight", r.flightNumber], ...(r.category === "REFUND" && !["SUCCESSFUL", "FAILED", "DECLINED", "CANCELLED"].includes(r.status) ? [["Estimated Processing Time", REFUND_TIME] as [string, string]] : []), ...(r.amountMinor == null ? [] : [[["APPROVED", "PROCESSING", "SUCCESSFUL"].includes(r.status) ? "Approved Amount" : "Estimated Amount", money(r.amountMinor, r.currency)] as [string, string]]), ["Last Updated", when(r.updatedAt)]])}
              {!!r.passengers?.length && <><h3 className="mt-7 text-sm text-slate-500">Passengers</h3><ul className="mt-1.5 space-y-1.5">{r.passengers.map((p) => <li key={p.ticketNumber} className="flex justify-between gap-6 font-semibold"><span>{p.firstName} {p.lastName}</span>{r.amountMinor != null && <span className="tabular-nums">{p.covered && p.amountMinor !== null ? money(p.amountMinor, r.currency) : "Not covered"}</span>}</li>)}</ul></>}
            </section>
            <RequestConversation key={String(asked)} id={r.reference} open={!["SUCCESSFUL", "FAILED", "DECLINED", "CANCELLED"].includes(r.status)} />
          </div>
          <section className={box}><h2 className="border-b border-slate-100 pb-5 text-lg font-bold">Manage Request</h2>
            <p className="mt-5 leading-7 text-slate-600">{NEXT[r.status]}</p>
            {r.note && <p className="mt-4 rounded-lg bg-slate-50 p-4 leading-7"><span className="block text-sm font-semibold">Message from the airline</span>{r.note}</p>}
            {asked ? <p role="status" className="mt-4 rounded-lg bg-amber-50 p-4 leading-7 text-amber-900">We've asked the airline to cancel this request. It will reply on this page.</p> : hours > 0 && <>
              <p className="my-5 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"><Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><span>You have <strong>{hours} {hours === 1 ? "hour" : "hours"}</strong> left to cancel this request.</span></p>
              <CancelRequest request={r} wide onDone={reload} />
            </>}
            <p className="mt-4 leading-7 text-slate-600">{["SUCCESSFUL", "FAILED", "DECLINED", "CANCELLED"].includes(r.status) ? "If you have questions, send us a message on this page." : "If you need to change this request, send us a message on this page."}</p>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}

/* Opens the newest request of one kind, for the Track Status links. */
export function LatestRequest({ category }: { category: Category }) {
  const { data, error, reload } = useLoad(api.getRequests);
  if (!data) return <PageContainer><LoadingState label="Loading your request..." error={error} onRetry={reload} /></PageContainer>;
  const found = data.find((r) => r.category === category);
  if (found) return <Navigate to={`/requests/${found.reference}`} replace />;
  return <EmptyPage title={category === "REFUND" ? "No refund request yet" : "No compensation claim yet"} text="Once you submit one, you can follow its progress here." link="See your options" />;
}
