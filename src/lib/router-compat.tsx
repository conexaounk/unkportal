// Small compatibility layer so migrated screens keep their original navigation calls.
import { Link as TLink } from "@tanstack/react-router";
import type { AnchorHTMLAttributes, ReactNode } from "react";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: string; replace?: boolean; children?: ReactNode };

export function Link({ to, replace, ...rest }: LinkProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <TLink to={to as any} replace={replace} {...(rest as any)} />;
}

