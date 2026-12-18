import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";

const EVT = "adm-nav";
const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  window.addEventListener(EVT, cb);
  return () => { window.removeEventListener("popstate", cb); window.removeEventListener(EVT, cb); };
};
const snapshot = () => location.pathname + location.search;

export function navigate(to: string): void {
  if (to === snapshot()) return;
  history.pushState(null, "", to);
  window.dispatchEvent(new Event(EVT));
  window.scrollTo({ top: 0 });
}

/** Mengembalikan path + query saat ini (mis. "/admin/booking?x=1"). */
export const useLocation = (): { path: string; query: URLSearchParams } => {
  const full = useSyncExternalStore(subscribe, snapshot);
  const [path, q = ""] = full.split("?");
  return { path: path.replace(/\/+$/, "") || "/", query: new URLSearchParams(q) };
};

export function Link({ to, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={to} {...rest} onClick={(e: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault(); navigate(to);
    }} />
  );
}
