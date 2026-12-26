export default function ErrorNote({ children }: { children?: string }) {
  return children ? <p role="alert" className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{children}</p> : null;
}
