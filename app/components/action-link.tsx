import Link from "next/link";

export function ActionLink({
  href,
  children,
  id,
}: {
  href: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <Link id={id} className="action" href={href}>
      {children}
      <i aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M5 12h12M13 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </i>
    </Link>
  );
}
