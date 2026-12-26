import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Download } from "lucide-react";
import PageContainer from "../components/PageContainer";
import EmptyPage from "../components/Atoms/EmptyPage";
import LoadingState from "../components/Atoms/LoadingState";
import PassengersRebooked from "../components/PassengersRebooked";
import { RebookDetails } from "../components/RebookFlightCards";
import { api } from "../lib/api";
import { brand } from "../lib/brand";
import { useLoad } from "../lib/useLoad";

export default function RebookingConfirmed() {
  const { flightId } = useParams<{ flightId: string }>();
  const { data, error, reload } = useLoad(async () => {
    const [flights, user, passengers] = await Promise.all([api.getRebookOptions(), api.getCurrentUser(), api.getPassengers()]);
    return { user, passengers, flight: flights.find((f) => f.id === flightId) };
  });

  if (!data) return <PageContainer><LoadingState label="Finalizing your itinerary..." error={error} onRetry={reload} /></PageContainer>;
  if (!data.flight) return <EmptyPage title="No rebooking yet" text="Choose a new flight first." to="/rebook" link="Browse flights" />;

  return (
    <PageContainer>
      <div className="mx-auto max-w-[800px] space-y-6 text-center">
        <div className="flex flex-col items-center gap-5 pt-4">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100"><CheckCircle2 className="h-9 w-9 text-emerald-600" aria-hidden="true" /></span>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Rebooking Confirmed</h1>
            <p className="mx-auto mt-3 max-w-lg text-base text-slate-500">Your flight has been successfully rebooked. We've sent a confirmation email with your updated eTickets to your registered email address.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-brand-700 bg-brand-100 p-7 font-semibold text-brand-700">
          <span className="text-sm uppercase">Booking Reference{brand.refShort === "PNR" && " (PNR)"}</span>
          <span className="text-4xl">{data.user.pnr}</span>
        </div>
        <div className="text-left"><RebookDetails heading="Confirmed Itinerary" selectedFlight={data.flight} /></div>
        <PassengersRebooked passengers={data.passengers} issued />
        <div className="no-print flex flex-wrap justify-center gap-4">
          <button type="button" onClick={() => window.print()} className="focus-ring flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold hover:bg-slate-50"><Download className="h-4 w-4" aria-hidden="true" />Download Itinerary</button>
          <Link to="/dashboard" className="focus-ring rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800">Back to Dashboard</Link>
        </div>
      </div>
    </PageContainer>
  );
}
