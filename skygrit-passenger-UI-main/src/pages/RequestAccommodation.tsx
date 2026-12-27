import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BedDouble, Info } from "lucide-react";
import PageContainer from "../components/PageContainer";
import BackLink from "../components/Atoms/BackLink";
import LoadingState from "../components/Atoms/LoadingState";
import HotelCard from "../components/HotelCard";
import { api } from "../lib/api";
import { getHotels } from "../lib/connectors";
import NotOffered from "../components/NotOffered";
import { useLoad } from "../lib/useLoad";
import ErrorNote from "../components/Atoms/ErrorNote";

export default function RequestAccommodationPage() {
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(async () => { const o = await api.getOptions(); return { o, ...(await getHotels(o)) }; });
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [failed, setFailed] = useState("");

  async function handleSelect(hotelId: string) {
    setSelectingId(hotelId);
    setFailed("");
    try {
      const hotel = data!.hotels.find((h) => h.id === hotelId)!, { stay } = data!;
      const next = await api.choose("ACCOMMODATION", data!.o, `Chosen hotel: ${hotel.name}. Check-in ${stay.checkIn}, check-out ${stay.checkOut}, ${stay.guests} guest(s).`, { hotelId: hotel.id }, [["Hotel", hotel.name], ["Check-in", stay.checkIn], ["Check-out", stay.checkOut]]);
      navigate("/confirm", { state: next });
    } catch (e) {
      setFailed((e as Error).message);
      setSelectingId(null);
    }
  }

  if (!data) {
    return (
      <PageContainer>
        <LoadingState label="Finding nearby hotels..." error={error} onRetry={reload} />
      </PageContainer>
    );
  }
  if (!data.o.options.some((o) => o.category === "ACCOMMODATION")) return <NotOffered options={data.o} title="Accommodation" />;
  const { hotels, stay: accommodationStay } = data;

  return (
    <PageContainer>
      <div className="space-y-4">
        <BackLink />

        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Select Accommodation</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Choose a complimentary hotel stay for {accommodationStay.guests} {accommodationStay.guests === 1 ? "guest" : "guests"} on {accommodationStay.checkIn}. The airline will confirm your room.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-brand-100 bg-surface-alt p-4 text-sm text-brand-800">
          <BedDouble className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Accommodation details:</span> {accommodationStay.guests} {accommodationStay.guests === 1 ? "guest" : "guests"}
            &bull; 1 Room &bull; {accommodationStay.nights} Night (Check-in: {accommodationStay.checkIn}
            , Check-out: {accommodationStay.checkOut})
          </p>
        </div>

        <ErrorNote>{failed}</ErrorNote>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hotels.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              onSelect={handleSelect}
              selecting={selectingId === hotel.id}
              disabled={!!selectingId}
            />
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-400 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Hotel allocation covers room charges and applicable taxes for one night. Extras such as
            room service and mini-bar are not included.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}