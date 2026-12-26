import { useState } from "react";
import { BedDouble, Calendar, Banknote, RefreshCw, Scale } from "lucide-react";
import PageContainer from "../components/PageContainer";
import StatusBanner from "../components/Atoms/StatusBanner";
import ErrorNote from "../components/Atoms/ErrorNote";
import FlightSummaryCard from "../components/FlightSummaryCard";
import OptionCard from "../components/DashboardOptionCard";
import ActiveRequestsTable from "../components/DashboardActiveRequests";
import LoadingState from "../components/Atoms/LoadingState";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";

export default function DashboardPage() {
  const { data: booking, error, reload } = useLoad(api.getBooking);
  const { data: requests, reload: reloadRequests } = useLoad(api.getActiveRequests);
  const [failed, setFailed] = useState("");

  if (!booking) {
    return <PageContainer><LoadingState label="Loading your booking..." error={error} onRetry={reload} /></PageContainer>;
  }

  async function handleCancelRequest(id: string) {
    setFailed("");
    try { await api.cancelRequest(id); } catch (e) { setFailed((e as Error).message); }
    await reloadRequests();
  }

  const flight = booking.originalFlight;

  return (
    <PageContainer>
      <div className="space-y-10">
        {flight.status === "cancelled" && booking.cancellationReason && (
          <StatusBanner title="Booking Status: Flight Cancelled" message={booking.cancellationReason} />
        )}

        <FlightSummaryCard flight={flight} bookingDate={booking.bookingDate} />

        <section>
          <h1 className="text-xl font-semibold text-slate-900">Available Options</h1>
          <p className="mt-1.5 text-base text-slate-500">Please select one of the following options to manage your disrupted flight.</p>

          <div className="mt-9">
            <OptionCard icon={RefreshCw} title="Accept Alternative Flight" description="Check out an alternative flight departing tomorrow at 10:00 AM." ctaLabel="View & Accept" to="/alternative-flight" recommended />
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <OptionCard icon={Calendar} title="Rebook Flight" description="Select a completely new flight from our schedule that better suits your travel plans." ctaLabel="Browse Flights" to="/rebook" />
            <OptionCard icon={Banknote} title="Request Refund" description="Request a full or partial refund" ctaLabel="Initiate Refund" to="/refund" secondaryText="Already applied?" secondaryLabel="Track Status" secondaryTo="/refund/status" />
            <OptionCard icon={BedDouble} title="Request Accommodation" description="Need a place to stay due to an overnight delay? Request a complimentary hotel voucher." ctaLabel="Request Hotel" to="/accommodation" />
            <OptionCard icon={Scale} title="Claim Compensation" description="Check your eligibility." ctaLabel="Claim Compensation" to="/compensation" secondaryText="Existing claim?" secondaryLabel="Track Status" secondaryTo="/compensation/status" />
          </div>
        </section>

        <ErrorNote>{failed}</ErrorNote>
        <ActiveRequestsTable requests={requests ?? []} onCancelRequest={handleCancelRequest} />
      </div>
    </PageContainer>
  );
}
