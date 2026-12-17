import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { Shell } from "./components/shell";
import { currentSession } from "@/lib/current-session";
import type { ClientScope } from "@/lib/audience";
import { clients } from "@/lib/sample";
import "./globals.css";
import "./rail.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "WGI 360", template: "%s · WGI 360" },
  description: "Weidert client dashboard.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const session = await currentSession();
  const theme = jar.get("wgi360_theme")?.value === "dark" ? "dark" : "light";
  const savedScope = jar.get("wgi360_scope")?.value;
  const initialScope: ClientScope | undefined =
    savedScope === "all" || (savedScope && Object.hasOwn(clients, savedScope)) ? (savedScope as ClientScope) : undefined;
  return (
    <html lang="en" data-theme={theme} className={inter.className} suppressHydrationWarning>
      <body>
        <Shell session={session} theme={theme} initialScope={initialScope}>{children}</Shell>
      </body>
    </html>
  );
}
