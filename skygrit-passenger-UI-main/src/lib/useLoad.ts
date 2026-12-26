import { useCallback, useEffect, useRef, useState } from "react";

/* Loads data for a page, keeps the error message if it fails, and can refresh on a timer. */
export function useLoad<T>(load: () => Promise<T>, every = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const fn = useRef(load);

  const reload = useCallback(() => fn.current().then((d) => { setData(d); setError(""); }, (e: Error) => setError(e.message)), []);

  useEffect(() => {
    let live = true;
    const get = () => fn.current().then((d) => { if (live) { setData(d); setError(""); } }, (e: Error) => { if (live) setError(e.message); });
    get();
    const timer = every ? setInterval(() => { if (!document.hidden) get(); }, every) : undefined;
    return () => { live = false; clearInterval(timer); };
  }, [every]);

  return { data, error, reload };
}
