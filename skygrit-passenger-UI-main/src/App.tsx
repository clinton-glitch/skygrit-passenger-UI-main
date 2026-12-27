import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ConfirmCodePage from "./pages/ConfirmCode";
import DashboardPage from "./pages/Dashboard";
import Login from "./pages/Login";
import RequestOptionPage from "./pages/RequestOption";
import RequestStatusPage, { LatestRequest } from "./pages/RequestStatus";
import { RebookOptions } from "./pages/RebookFlight";
import RequestAccommodationPage from "./pages/RequestAccommodation";
import ReviewAlternativeFlightPage from "./pages/ReviewProposedFlight";
import ReviewSelectedFlightPage from "./pages/ReviewSelectedFlight";
import { api } from "./lib/api";
import { endSession, getSession } from "./lib/http";

/* Every page here needs a signed-in passenger. */
function SignedIn() {
  const navigate = useNavigate();
  const session = getSession();
  const expiresAt = session?.expiresAt;

  useEffect(() => {
    const leave = (e: Event) => navigate("/login", { replace: true, state: { news: (e as CustomEvent<string>).detail } });
    window.addEventListener("signed-out", leave);
    const timer = expiresAt ? setTimeout(() => endSession(true), expiresAt - Date.now()) : undefined;
    return () => { window.removeEventListener("signed-out", leave); clearTimeout(timer); };
  }, [navigate, expiresAt]);

  if (!session) return <Navigate to="/login" replace />;
  const { profile: p } = session;
  return <><Navbar userName={`${p.firstName} ${p.lastName}`} pnr={p.pnr} onSignOut={api.signOut} /><Outlet /></>;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="min-h-screen bg-surface text-slate-900">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route element={<SignedIn />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/alternative-flight" element={<ReviewAlternativeFlightPage />} />
          <Route path="/rebook" element={<RebookOptions />} />
          <Route path="/rebook/:flightId" element={<ReviewSelectedFlightPage />} />
          <Route path="/accommodation" element={<RequestAccommodationPage />} />
          <Route path="/refund" element={<RequestOptionPage key="refund" category="REFUND" />} />
          <Route path="/compensation" element={<RequestOptionPage key="compensation" category="COMPENSATION" />} />
          <Route path="/confirm" element={<ConfirmCodePage />} />
          <Route path="/requests/:reference" element={<RequestStatusPage />} />
          <Route path="/refund/status" element={<LatestRequest key="refund" category="REFUND" />} />
          <Route path="/compensation/status" element={<LatestRequest key="compensation" category="COMPENSATION" />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </div>
  );
}
