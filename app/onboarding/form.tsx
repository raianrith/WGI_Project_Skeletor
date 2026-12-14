"use client";

import { useActionState, useState } from "react";
import { PlatformPicker } from "@/app/components/platform-picker";
import { saveOnboarding, type OnboardingState } from "./actions";

type Person = { key: string; name: string; email: string; phone: string };

const empty: OnboardingState = { error: "" };

function blankPerson(): Person {
  return { key: crypto.randomUUID(), name: "", email: "", phone: "" };
}

export function OnboardingForm() {
  const [state, action, pending] = useActionState(saveOnboarding, empty);
  const [step, setStep] = useState<1 | 2>(1);
  const [client, setClient] = useState("");
  const [people, setPeople] = useState<Person[]>([blankPerson()]);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [others, setOthers] = useState<Record<string, string>>({});
  const [localError, setLocalError] = useState("");

  function updatePerson(key: string, field: "name" | "email" | "phone", value: string) {
    setPeople((current) => current.map((person) => (person.key === key ? { ...person, [field]: value } : person)));
  }

  function next() {
    const named = client.trim();
    const filled = people.filter((person) => person.name.trim() || person.email.trim() || person.phone.trim());
    if (!named) {
      setLocalError("Name the client.");
      return;
    }
    if (!filled.length || filled.some((person) => !person.name.trim() || !person.email.trim())) {
      setLocalError("Each person needs a name and an email.");
      return;
    }
    if (filled.some((person) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email.trim()))) {
      setLocalError("Use a full email for each person.");
      return;
    }
    setLocalError("");
    setStep(2);
  }

  function toggle(id: string) {
    setPlatforms((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  if (state.saved) {
    return (
      <div className="onboard-done">
        <p className="lede">{state.saved.name} is saved. {state.saved.people} {state.saved.people === 1 ? "person" : "people"}. {state.saved.platforms.length ? state.saved.platforms.join(", ") : "No platforms selected."}</p>
        <p className="lede">This is the intake only. The dashboard does not have a warehouse connection for this client yet.</p>
      </div>
    );
  }

  return (
    <form
      className="onboard"
      action={action}
      onSubmit={(event) => {
        if (step === 1) {
          event.preventDefault();
          next();
        }
      }}
    >
      <div className="onboard-steps" aria-label="Steps">
        <span aria-current={step === 1 ? "step" : undefined}>1. Client</span>
        <span aria-current={step === 2 ? "step" : undefined}>2. Platforms</span>
      </div>
      {step === 1 ? (
        <div className="onboard-step">
          <label className="setup-field">
            Client name
            <input name="client" value={client} onChange={(event) => setClient(event.target.value)} autoComplete="organization" required />
          </label>
          <fieldset className="onboard-people">
            <legend>People</legend>
            {people.map((person, index) => (
              <div className="onboard-person" key={person.key}>
                <label className="setup-field">
                  Name
                  <input name="personName" value={person.name} onChange={(event) => updatePerson(person.key, "name", event.target.value)} autoComplete="name" />
                </label>
                <label className="setup-field">
                  Email
                  <input name="personEmail" type="email" value={person.email} onChange={(event) => updatePerson(person.key, "email", event.target.value)} autoComplete="email" />
                </label>
                <label className="setup-field">
                  Phone
                  <input name="personPhone" type="tel" value={person.phone} onChange={(event) => updatePerson(person.key, "phone", event.target.value)} autoComplete="tel" />
                </label>
                {people.length > 1 ? (
                  <button
                    type="button"
                    className="onboard-remove"
                    onClick={() => setPeople((current) => current.filter((item) => item.key !== person.key))}
                  >
                    Remove<span className="sr"> person {index + 1}</span>
                  </button>
                ) : <span />}
              </div>
            ))}
            <button type="button" className="onboard-add" onClick={() => setPeople((current) => [...current, blankPerson()])}>
              Add a person
            </button>
          </fieldset>
        </div>
      ) : (
        <div className="onboard-step">
          <input type="hidden" name="client" value={client} />
          {people.map((person) => (
            <span key={person.key}>
              <input type="hidden" name="personName" value={person.name} />
              <input type="hidden" name="personEmail" value={person.email} />
              <input type="hidden" name="personPhone" value={person.phone} />
            </span>
          ))}
          <p className="lede">Choose every platform this client can pull data from.</p>
          <PlatformPicker
            selected={platforms}
            others={others}
            onToggle={toggle}
            onToggleOther={(group) => setOthers((current) => {
              if (Object.prototype.hasOwnProperty.call(current, group)) {
                const next = { ...current };
                delete next[group];
                return next;
              }
              return { ...current, [group]: "" };
            })}
            onOtherText={(group, text) => setOthers((current) => ({ ...current, [group]: text }))}
          />
        </div>
      )}
      {localError || state.error ? <p className="setup-error">{localError || state.error}</p> : null}
      <div className="onboard-actions">
        {step === 2 ? <button type="button" className="onboard-add" onClick={() => { setLocalError(""); setStep(1); }}>Back</button> : null}
        {step === 1 ? (
          <button type="button" className="setup-save" onClick={next}>Next</button>
        ) : (
          <button type="submit" className="setup-save" disabled={pending}>{pending ? "Saving" : "Save client"}</button>
        )}
      </div>
    </form>
  );
}
