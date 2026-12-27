import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import DashboardPage from "./pages/Dashboard";
import Login from "./pages/Login";
import ReviewAlternativeFlightPage from "./pages/ReviewProposedFlight";
import AlternativeFlightConfirmedPage from "./pages/ConfirmedAlternativeFlight";
import Navbar from "./components/Navbar";
import { RebookOptions } from "./pages/RebookFlight";
import ReviewSelectedFlightPage from "./pages/ReviewSelectedFlight";
import RebookingConfirmed from "./pages/RebookingConfirmed";
import RequestRefundPage from "./pages/RequestRefundPage";
import RefundSubmittedPage from "./pages/RefundSubmittedPage";
import RequestStatusPage from "./pages/RequestStatusPage";
import RequestAccommodationPage from "./pages/RequestAccommodation";
import AccommodationConfirmedPage from "./pages/AccommodationConfirmed";
import ClaimCompensationPage from "./pages/ClaimCompensation";
import ReviewClaimDetailsPage from "./pages/ReviewClaimDetails";
import ClaimSubmittedPage from "./pages/ClaimSubmitted";
import ConfirmCodePage from "./pages/ConfirmCode";
import { currentUser } from "./mockData/DashboardData";

function WithNavbar() {
  const navigate = useNavigate();
  return (
    <>
      <Navbar userName={currentUser.name} pnr={currentUser.pnr} onSignOut={() => navigate("/login")} />
      <Outlet />
    </>
  );
}

function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="min-h-screen bg-surface text-slate-900">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route element={<WithNavbar />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/confirm" element={<ConfirmCodePage />} />
          <Route path="/alternative-flight" element={<ReviewAlternativeFlightPage />} />
          <Route path="/alternative-flight/confirmed" element={<AlternativeFlightConfirmedPage />} />
          <Route path="/rebook" element={<RebookOptions />} />
          <Route path="/rebook/:flightId" element={<ReviewSelectedFlightPage />} />
          <Route path="/rebook/:flightId/confirmed" element={<RebookingConfirmed />} />
          <Route path="/refund" element={<RequestRefundPage />} />
          <Route path="/refund/submitted" element={<RefundSubmittedPage />} />
          <Route path="/refund/status" element={<RequestStatusPage key="refund" type="Refund" />} />
          <Route path="/accommodation" element={<RequestAccommodationPage />} />
          <Route path="/accommodation/confirmed" element={<AccommodationConfirmedPage />} />
          <Route path="/compensation" element={<ClaimCompensationPage />} />
          <Route path="/compensation/review" element={<ReviewClaimDetailsPage />} />
          <Route path="/compensation/submitted" element={<ClaimSubmittedPage />} />
          <Route path="/compensation/status" element={<RequestStatusPage key="compensation" type="Compensation" />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </div>
  );
}

export default App;
