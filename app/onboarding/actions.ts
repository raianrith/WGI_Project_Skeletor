"use server";

import { upsertClientRecord } from "@/lib/client-records";
import { currentSession } from "@/lib/current-session";
import { knownPlatform, platformLabel, readPlatformOthers } from "@/lib/onboarding";

export type OnboardingState = { error: string; saved?: { name: string; people: number; platforms: string[] } };

type Person = { name: string; email: string; phone: string };

function clean(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function saveOnboarding(_state: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.ready) return { error: "Sign in as Weidert to save a client." };

  const name = clean(String(formData.get("client") ?? ""), 120);
  if (!name) return { error: "Name the client." };

  const names = formData.getAll("personName").map((item) => clean(String(item), 80));
  const emails = formData.getAll("personEmail").map((item) => clean(String(item), 120).toLowerCase());
  const phones = formData.getAll("personPhone").map((item) => clean(String(item), 40));
  const people: Person[] = [];
  for (let index = 0; index < names.length; index += 1) {
    const person = { name: names[index] ?? "", email: emails[index] ?? "", phone: phones[index] ?? "" };
    if (!person.name && !person.email && !person.phone) continue;
    if (!person.name || !person.email) return { error: "Each person needs a name and an email." };
    if (!validEmail(person.email)) return { error: "Use a full email for each person." };
    people.push(person);
  }
  if (!people.length) return { error: "Add at least one person." };

  const platforms = [...new Set(formData.getAll("platform").map((item) => String(item)).filter(knownPlatform))];
  const extra = readPlatformOthers(formData);
  if (extra.error) return { error: extra.error };
  await upsertClientRecord({
    id: crypto.randomUUID(),
    name,
    people,
    platforms,
    others: extra.others,
    savedBy: session.email,
  });

  return {
    error: "",
    saved: {
      name,
      people: people.length,
      platforms: [...platforms.map(platformLabel), ...extra.others.map((item) => item.text)],
    },
  };
}
