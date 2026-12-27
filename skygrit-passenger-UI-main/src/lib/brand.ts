import logo from "../assets/rwandair-logo.jpg";
import photo from "../assets/booking-rwandair.jpg";

export const brand = { name: "RwandAir", backTo: "Back to RwandAir", website: "https://rwandair.com", logo, photo };
export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
/* Some refunds have no amount until staff have looked at the request. */
export const refundAmountText = (n: number | null) => (n === null ? "Set after review" : naira(n));
