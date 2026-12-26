import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface OptionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  ctaLabel: string;
  to: string;
  recommended?: boolean;
  secondaryText?: string;
  secondaryLabel?: string;
  secondaryTo?: string;
}

export default function OptionCard({ icon: Icon, title, description, ctaLabel, to, recommended, secondaryText, secondaryLabel, secondaryTo }: OptionCardProps) {
  const icon = (
    <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#ffa726] text-brand-700">
      <Icon className="h-7 w-7" />
    </span>
  );

  // The recommended option is one wide card above the others.
  if (recommended) {
    return (
      <div className="relative flex flex-col gap-5 rounded-xl border-2 border-brand-700 bg-white p-6 shadow-sm sm:p-9 md:flex-row md:items-center">
        <span className="absolute -top-3.5 left-6 rounded-full bg-brand-700 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white sm:left-9">Recommended</span>
        {icon}
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
          <p className="mt-1.5 text-base text-slate-500">{description}</p>
        </div>
        <Link to={to} className="focus-ring inline-flex h-14 items-center justify-center rounded-lg bg-brand-700 px-8 text-base font-semibold text-white transition-colors hover:bg-brand-800 md:w-64">{ctaLabel}</Link>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      {icon}
      <h3 className="mt-7 text-xl font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 mb-6 flex-1 text-base leading-7 text-slate-500">{description}</p>
      <Link to={to} className="focus-ring inline-flex h-[52px] w-full items-center justify-center rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-800 transition-colors hover:bg-slate-50 active:bg-slate-100">{ctaLabel}</Link>
      <div className="mt-5 flex min-h-12 items-end justify-between text-sm">
        {secondaryLabel && secondaryTo && (
          <div className="flex w-full items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-slate-500">{secondaryText}</span>
            <Link to={secondaryTo} className="focus-ring font-semibold text-brand-700 hover:text-brand-800">{secondaryLabel} &rarr;</Link>
          </div>
        )}
      </div>
    </div>
  );
}
