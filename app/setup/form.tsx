"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { signOut } from "../login/actions";
import { saveSetup, type SetupState } from "./actions";
import { clients, type ClientId } from "@/lib/sample";
import { accountInitials } from "@/lib/session";

const order: ClientId[] = ["pq", "apex", "northline"];

export function SetupForm({
  email,
  name,
  selected,
  allClients,
  hasPhoto,
  editing,
  mode,
}: {
  email: string;
  name: string;
  selected: ClientId[];
  allClients: boolean;
  hasPhoto: boolean;
  editing: boolean;
  mode: "all" | "profile" | "roster";
}) {
  const [state, action, pending] = useActionState(saveSetup, { error: "" } satisfies SetupState);
  const [written, setWritten] = useState(name);
  const [picked, setPicked] = useState<ClientId[]>(allClients ? order : selected);
  const [all, setAll] = useState(allClients || order.every((id) => selected.includes(id)));
  const [preview, setPreview] = useState(hasPhoto ? "/account/photo" : "");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [localError, setLocalError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const initials = useMemo(() => accountInitials({ name: written, email }), [written, email]);

  function chooseFile(file: File | undefined) {
    setLocalError("");
    if (!file) return;
    if (file.size > 2 * 1000 * 1000) {
      setLocalError("Use a JPEG, PNG, or WebP photo under 2 MB.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setRemovePhoto(false);
    setPreview((current) => {
      if (current.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function toggleAll(checked: boolean) {
    setAll(checked);
    setPicked(checked ? order : []);
  }

  function toggleOne(id: ClientId, checked: boolean) {
    const next = checked ? [...picked, id] : picked.filter((item) => item !== id);
    setPicked(next);
    setAll(order.every((item) => next.includes(item)));
  }

  return (
    <div className="setup-form">
    <form action={action}>
      {mode === "roster" ? <input type="hidden" name="keepName" value="1" /> : null}
      {mode === "profile" ? <input type="hidden" name="keepAccess" value="1" /> : null}
      {mode === "roster" ? null : (
      <div className="setup-field">
        <label htmlFor="account-name">Your name</label>
        <input id="account-name" name="name" value={written} onChange={(event) => setWritten(event.target.value)} autoComplete="name" required maxLength={80} />
      </div>
      )}
      {mode === "roster" ? null : (
      <div className="setup-photo-row">
        {preview ? <img className="account-mark" src={preview} alt="" /> : <span className="account-mark" aria-hidden="true">{initials}</span>}
        <div>
          <label className="setup-file">
            {preview ? "Change photo" : "Add a photo"}
            <input
              ref={fileRef}
              type="file"
              name="photo"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
          </label>
          {preview ? (
            <button
              type="button"
              onClick={() => {
                setPreview((current) => {
                  if (current.startsWith("blob:")) URL.revokeObjectURL(current);
                  return "";
                });
                setRemovePhoto(true);
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              Remove photo
            </button>
          ) : null}
        </div>
      </div>
      )}
      {mode === "roster" ? null : <input type="hidden" name="removePhoto" value={removePhoto ? "1" : "0"} />}
      {mode === "profile" ? null : (
      <>
      <input type="hidden" name="all" value={all ? "1" : "0"} />
      <fieldset className="setup-clients">
        <legend>Clients</legend>
        <label className="setup-all">
          <input type="checkbox" checked={all} onChange={(event) => toggleAll(event.target.checked)} />
          All clients
        </label>
        {order.map((id) => (
          <label key={id}>
            <input type="checkbox" name="clients" value={id} checked={picked.includes(id)} onChange={(event) => toggleOne(id, event.target.checked)} />
            {clients[id].name}
            {clients[id].standIn ? <small>Stand-in</small> : null}
          </label>
        ))}
      </fieldset>
      </>
      )}
      {state.error || localError ? <p className="setup-error" role="alert">{state.error || localError}</p> : null}
      <button className="setup-save" type="submit" disabled={pending}>{pending ? "Saving" : editing ? "Save changes" : "Save account"}</button>
    </form>
    <form action={signOut}>
      <button className="setup-leave" type="submit">Sign out</button>
    </form>
    </div>
  );
}
