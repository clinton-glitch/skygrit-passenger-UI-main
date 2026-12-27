import EmptyPage from "./Atoms/EmptyPage";
import type { Options } from "../types/api";

/* Shown when a page is opened for something the airline doesn't offer on this booking. */
export default function NotOffered({ options, title }: { options: Options; title: string }) {
  if (!options.passengers.some((p) => p.selectable)) return <EmptyPage title="You already have a request" text="Everyone on this booking is already in a request for this flight. You can follow it from your dashboard." />;
  return <EmptyPage title={`${title} isn't available`} text="The airline doesn't offer this for your ticket or this disruption. Please choose another option or contact the airline." link="See your options" />;
}
