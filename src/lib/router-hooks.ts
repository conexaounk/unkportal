import {
  useNavigate as useTanstackNavigate,
  useParams as useTanstackParams,
} from "@tanstack/react-router";

export function useNavigate() {
  const navigate = useTanstackNavigate();
  return (to: string | number, opts?: { replace?: boolean }) => {
    if (typeof to === "number") {
      window.history.go(to);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void navigate({ to: to as any, replace: opts?.replace });
  };
}

export function useParams<
  T extends Record<string, string | undefined> = Record<string, string | undefined>,
>(): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (useTanstackParams as any)({ strict: false }) as T;
}
