import { Link } from "react-router-dom";
import PageContainer from "../PageContainer";

export default function EmptyPage({ title, text, to = "/dashboard", link = "Return to Dashboard" }: { title: string; text: string; to?: string; link?: string }) {
  return (
    <PageContainer>
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-900">{title}</p>
        <p className="text-sm text-slate-500">{text}</p>
        <Link to={to} className="focus-ring font-semibold text-brand-700 hover:text-brand-800">{link} &rarr;</Link>
      </div>
    </PageContainer>
  );
}
