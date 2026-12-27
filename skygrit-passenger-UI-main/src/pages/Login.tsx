import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import DatePickerField from "../components/DatePicker/DatepickerField";
import { brand } from "../lib/brand";

const field = "h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

const Login = () => {
  const [pnr, setPnr] = useState("");
  const [lastName, setLastName] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [help, setHelp] = useState(false);
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    navigate("/dashboard");
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[34.6%_1fr]">
      <div className="flex flex-col items-center px-6 py-10">
        <div className="flex w-full max-w-[416px] flex-1 flex-col">
          <button type="button" onClick={() => window.history.back()} className="focus-ring inline-flex items-center gap-2 self-start font-medium text-brand-700 hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {brand.backTo}
          </button>

          <main className="my-auto py-12">
            <h1 className="text-[40px] leading-[46px] font-semibold text-[#263238]">Post-Booking Management Portal</h1>
            <p className="mt-3 text-slate-500">Access your booking information</p>

            <form className="mt-8 flex flex-col gap-5" onSubmit={handleLogin}>
              <div>
                <label htmlFor="pnr" className="mb-2 block font-medium">PNR/Ticket Number *</label>
                <input id="pnr" className={field} type="text" autoComplete="off" autoCapitalize="characters" value={pnr} placeholder="Enter PNR/Ticket Number" required onChange={(e) => setPnr(e.target.value)} />
              </div>
              <div>
                <label htmlFor="lastname" className="mb-2 block font-medium">Last Name *</label>
                <input id="lastname" className={field} type="text" autoComplete="family-name" value={lastName} placeholder="Enter last name" required onChange={(e) => setLastName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="bookingDate" className="mb-2 block font-medium">Booking Date (Optional)</label>
                <DatePickerField id="bookingDate" value={bookingDate} onChange={setBookingDate} placeholder="Enter booking date" maxDate={new Date()} />
              </div>
              <button type="submit" className="focus-ring h-14 w-full rounded-lg bg-brand-700 text-base font-medium text-white transition-colors hover:bg-brand-800">
                Access Booking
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
};

export default Login;
