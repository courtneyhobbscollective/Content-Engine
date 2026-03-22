"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs: { segment: string; label: string }[] = [
  { segment: "overview", label: "Overview" },
  { segment: "brain", label: "Brand Brain" },
  { segment: "strategy", label: "Strategy" },
  { segment: "ideas", label: "Content ideas" },
  { segment: "context", label: "Brand context" },
];

export function BrandSubNav({ brandId }: { brandId: string }) {
  const pathname = usePathname();
  const base = `/app/brands/${brandId}`;

  return (
    <nav
      className="flex gap-1 flex-wrap border-b border-charcoal/10 -mx-1 px-1"
      aria-label="Brand sections"
    >
      {tabs.map(({ segment, label }) => {
        const href = `${base}/${segment}`;
        const active = pathname === href;
        return (
          <Link
            key={segment}
            href={href}
            className={
              active
                ? "px-3 py-2 text-sm font-medium text-charcoal border-b-2 border-brass -mb-px bg-charcoal/[0.02] rounded-t-md"
                : "px-3 py-2 text-sm text-charcoal/75 hover:text-brass hover:bg-charcoal/5 rounded-t-md"
            }
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
