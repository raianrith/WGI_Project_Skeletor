import type { Metadata } from "next";
import { SourceLogo } from "../components/source-logo";
import { SignInForm } from "./form";

export const metadata: Metadata = {
  title: "Sign in",
};

const sources = ["Google Ads", "Microsoft Advertising", "LinkedIn", "Google Analytics", "Search Console", "HubSpot"];

const notices: Record<string, string> = {
  google: "Google sign-in is not set up on this server.",
  domain: "Use a Weidert Group Google account.",
  denied: "Google sign-in was cancelled.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const notice = params.error ? notices[params.error] || "" : "";

  return (
    <main className="gate">
      <Sky />
      <div className="gate-stage">
        <div className="gate-story">
          <a className="gate-brand" href="https://www.weidert.com/" aria-label="Weidert Group">
            <img src="/weidert-logo.svg" alt="Weidert Group" />
          </a>
          <h1>
            WGI
            <span className="gate-dial">360</span>
          </h1>
          <p className="lede">All your reporting, in one place.</p>
          <ul className="gate-sources">
            {sources.map((name) => (
              <li key={name}>
                <SourceLogo name={name} />
                <span>{name === "Microsoft Advertising" ? "Microsoft" : name === "Google Analytics" ? "Analytics" : name}</span>
              </li>
            ))}
          </ul>
        </div>
        <section className="gate-panel" aria-label="Sign in">
          <SignInForm notice={notice} />
        </section>
      </div>
    </main>
  );
}

const sky = [
  { name: "Google Ads", spot: "a" },
  { name: "Google Analytics", spot: "b" },
  { name: "HubSpot", spot: "c" },
  { name: "LinkedIn", spot: "d" },
  { name: "Search Console", spot: "e" },
  { name: "Microsoft Advertising", spot: "f" },
];

function Sky() {
  return (
    <div className="gate-sky" aria-hidden="true">
      {sky.map((piece) => (
        <span key={piece.spot} className={`gate-float ${piece.spot}`}>
          <SourceLogo name={piece.name} />
        </span>
      ))}
    </div>
  );
}
