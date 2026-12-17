import type { ClientId } from "@/lib/sample";

export function ClientMark({ id }: { id: ClientId | "all" }) {
  if (id === "all") return <AllClientsMark />;
  return <QuincyMark />;
}

function AllClientsMark() {
  return (
    <svg className="client-mark" viewBox="0 0 48 48" role="img" aria-label="All clients">
      <rect width="48" height="48" rx="12" fill="#111111" />
      <rect x="11" y="11" width="10" height="10" rx="2" fill="#ffffff" />
      <rect x="27" y="11" width="10" height="10" rx="2" fill="#ffffff" />
      <rect x="11" y="27" width="10" height="10" rx="2" fill="#ffffff" />
      <rect x="27" y="27" width="10" height="10" rx="2" fill="#ffffff" />
    </svg>
  );
}

function QuincyMark() {
  return (
    <svg className="client-mark" viewBox="0 0 48 48" role="img" aria-label="Precision Quincy">
      <rect width="48" height="48" rx="12" fill="#111111" />
      <path
        d="M16 10h11.2c5.4 0 9 3.4 9 8.4 0 5.2-3.8 8.6-9.2 8.6H21v11h-5V10zm5 5v7.2h5.4c2.5 0 4.1-1.4 4.1-3.6s-1.6-3.6-4.1-3.6H21z"
        fill="#ffffff"
      />
      <circle cx="35.5" cy="35.5" r="4.2" fill="#e10600" />
    </svg>
  );
}
