"use client";

import { useActionState, useEffect, useState } from "react";
import { signIn, type Door, type SignInState } from "./actions";

export function SignInForm({ notice }: { notice: string }) {
  const [state, action, pending] = useActionState(signIn, { error: notice, attempt: 0 });
  const [door, setDoor] = useState<Door>("wgi");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (state.error) setPassword("");
  }, [state.attempt, state.error]);

  return (
    <form action={action}>
      <input type="hidden" name="door" value={door} />
      <div className="gate-doors" role="group" aria-label="Sign-in type">
        <button type="button" aria-pressed={door === "wgi"} onClick={() => setDoor("wgi")}>
          Weidert
        </button>
        <button type="button" aria-pressed={door === "client"} onClick={() => setDoor("client")}>
          Client
        </button>
      </div>
      <p className="gate-note">
        {door === "wgi" ? "For Weidert Group employees." : "Opens this client's portal only."}
      </p>
      {door === "wgi" ? (
        <>
          <a className="gate-google" href="/login/google">
            <GoogleMark />
            Sign in with Google
          </a>
          <p className="gate-or">or use a password</p>
        </>
      ) : null}
      <div className="gate-field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="gate-field">
        <label htmlFor="password">Password</label>
        <div className="gate-password">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            className="gate-reveal"
            aria-pressed={visible}
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>
      {state.error ? <p className="gate-error" role="alert">{state.error}</p> : null}
      <button className="gate-submit" type="submit" disabled={pending}>
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.6.4-2.4V6.5H1.4C.5 8.2 0 10 0 12s.5 3.8 1.4 5.5l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z" />
    </svg>
  );
}

function Eye() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12S6.2 6.5 12 6.5 21.5 12 21.5 12 17.8 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 4.5 20 19" />
      <path d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.6 0 1.1-.1 1.6-.4M6.1 7.2C4.2 8.5 2.5 12 2.5 12S6.2 17.5 12 17.5c1.3 0 2.5-.3 3.5-.8M10.2 6.7c.6-.1 1.2-.2 1.8-.2 5.8 0 9.5 5.5 9.5 5.5s-.8 1.2-2.2 2.5" />
    </svg>
  );
}
