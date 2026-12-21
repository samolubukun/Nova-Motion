"use client";

import Link, { type LinkProps } from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

export interface NavLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    LinkProps {
  exact?: boolean;
}

export function NavLink({
  href,
  exact = false,
  className,
  children,
  ...props
}: NavLinkProps) {
  const pathname = usePathname();
  const hrefStr = typeof href === "string" ? href : href.pathname ?? "";
  const isActive = exact
    ? pathname === hrefStr
    : hrefStr === "/studio"
      ? pathname === "/studio"
      : pathname === hrefStr || pathname.startsWith(`${hrefStr}/`);

  return (
    <Link
      href={href}
      data-active={isActive ? "" : undefined}
      aria-current={isActive ? "page" : undefined}
      className={className}
      {...props}
    >
      {children}
    </Link>
  );
}
