import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock } from "lucide-react";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import EmptyPage from "../components/Atoms/EmptyPage";
import ErrorNote from "../components/Atoms/ErrorNote";
import LoadingState from "../components/Atoms/LoadingState";
import StatusBadge, { statusToTone } from "../components/Atoms/StatusBadge";
import RequestConversation from "../components/RequestConversation";
import StatusStepper from "../components/StatusStepper";
import { api } from "../lib/api";
import { naira } from "../lib/brand";
import { useLoad } from "../lib/useLoad";

/* Follows a refund or a compensation claim. */
export default function RequestStatusPage({ type }: { type: "Refund" | "Compensation" }) {
  const refund = type === "Refund";
  const navigate = useNavigate();
  const [cancelling, setCancelling] = useState(false);
  const [failed, setFailed] = useState("");
  const { data, error, reload } = useLoad(async () => {
    const [requests, booking] = await Promise.all([api.getActiveRequests(), api.getBooking()]);
    return { request: requests.find((r) => r.type === type), booking };
  });

  if (!data) return <PageContainer><LoadingState label="Loading your request..." error={error} onRetry={reload} /></PageContainer>;
  const { request: r, booking } = data;
  if (!r) return <EmptyPage title={refund ? "No refund request yet" : "No compensation claim yet"} text={`Once you submit ${refund ? "a refund request" : "a claim"}, you can follow its progress here.`} to={refund ? "/refund" : "/compensation"} link={refund ? "Request a refund" : "Claim compensation"} />;

  async function handleCancel() {
    setCancelling(true); setFailed("");
    try { await api.cancelRequest(r!.id); navigate("/dashboard"); }
    catch (e) { setFailed((e as Error).message); setCancelling(false); }
  }

  const f = booking.originalFlight;
  const left = r.cancellable ? r.cancelWindow : "";
  const label = r.status === "Review" ? "In Review" : r.status;
  const fact = (name: string, value: string, strong = false) => <div><dt className="text-sm text-slate-500">{name}</dt><dd className={`mt-1.5 font-semibold ${strong ? "text-lg text-brand-700" : "text-slate-900"}`}>{value}</dd></div>;

  return (
    <PageContainer>
      <div className="space-y-6">
        <BackLink />
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{refund ? "Refund Request Status" : "Compensation Claim Status"}</h1>
          <p className="mt-2 text-base text-slate-500">Track the progress of your {refund ? "refund request" : "claim"} for flight {f.flightNumber}.</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-100 pb-7">
            <dl className="grid flex-1 gap-6 sm:grid-cols-3">
              {([["Request ID", r.referenceId], ["Request Type", refund ? "Full Refund" : "Compensation"], ["Date Submitted", r.dateSubmitted]]).map(([k, v]) => <div key={k}><dt className="text-sm uppercase text-slate-500">{k}</dt><dd className="mt-1.5 text-lg font-bold">{v}</dd></div>)}
            </dl>
            <span role="status"><StatusBadge label={label} tone={statusToTone(label)} solid /></span>
          </div>
          <div className="overflow-x-auto pt-8"><div className="min-w-[440px]"><StatusStepper steps={r.steps} /></div></div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              <h2 className="border-b border-slate-100 pb-5 text-lg font-bold">Request Details</h2>
              <dl className="mt-6 grid gap-x-6 gap-y-7 sm:grid-cols-2">
                {fact("Original Flight", `${f.flightNumber} (${f.from.code} - ${f.to.code})`)}
                {fact("Passenger", booking.passengerName)}
                {fact(refund ? "Refund Method" : "Compensation", r.methodLabel ?? "-")}
                {fact("Estimated Processing Time", r.processing ?? "-")}
                {fact("Reason", r.reason ?? "-")}
                {r.amount > 0 && fact(r.status === "Approved" ? "Approved Amount" : "Estimated Amount", naira(r.amount), true)}
              </dl>
            </div>
            <RequestConversation id={r.id} open={["Pending", "Review", "In Progress"].includes(r.status)} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="border-b border-slate-100 pb-5 text-lg font-bold">Manage Request</h2>
            {r.status === "Approved" ? (
              <p className="mt-5 leading-7 text-slate-600">Your {refund ? "refund" : "claim"} has been approved. {refund ? "The money will follow within the processing time shown." : "We'll send the details to your email address."}</p>
            ) : r.status === "Processing" ? (
              <p className="mt-5 leading-7 text-slate-600">Your {refund ? "refund" : "compensation"} is being arranged. We'll email you when it's done.</p>
            ) : r.status === "Completed" ? (
              <p className="mt-5 leading-7 text-slate-600">Your {refund ? "refund" : "claim"} is complete. There is nothing more you need to do.</p>
            ) : r.status === "Failed" ? (
              <p className="mt-5 leading-7 text-slate-600">We couldn't complete this {refund ? "refund" : "claim"}. {r.note} Send us a message on this page and we'll help you sort it out.</p>
            ) : r.status === "Declined" ? (
              <p className="mt-5 leading-7 text-slate-600">We're sorry, this {refund ? "refund request" : "claim"} was declined. {r.note} Send us a message on this page if you have questions or want another review.</p>
            ) : left ? (
              <>
                <p className="mt-5 leading-7 text-slate-600">{refund ? "If you have changed your mind or wish to select an alternative option like Rebooking, you can cancel this refund request before it is processed." : "If you have changed your mind, you can cancel this claim before it is processed."}</p>
                <p className="my-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"><Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><span>You have <strong>{left}</strong> left to cancel this request according to airline policy.</span></p>
                <ErrorNote>{failed}</ErrorNote>
                <button type="button" onClick={handleCancel} disabled={cancelling} className="focus-ring mt-2 h-[52px] w-full rounded-lg border border-red-500 font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60">{cancelling ? "Cancelling..." : refund ? "Cancel Refund Request" : "Cancel Claim"}</button>
              </>
            ) : <p className="mt-5 leading-7 text-slate-600">The 48-hour cancellation window has passed. Please contact our support team if you need to change this request.</p>}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
