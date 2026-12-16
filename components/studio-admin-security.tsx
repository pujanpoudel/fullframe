"use client";
import { useEffect, useState } from "react";
import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnError } from "@simplewebauthn/browser";
import type { SecuritySummary } from "@/lib/cms/security";

type Confirm = (title: string, details: string, action: string, run: () => void) => void;
type Result = { summary?: SecuritySummary; recoveryCodes?: string[]; error?: string };

class ConfirmNeeded extends Error {}
async function post(url: string, body: object) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (response.status === 403 && result.confirm) throw new ConfirmNeeded(result.error);
  if (!response.ok) throw new Error(result.error || "Something went wrong. Try again.");
  return result;
}
const call = (body: object): Promise<Result & Record<string, unknown>> => post("/api/admin/security", body);
const date = (value?: string) => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

export function StudioAdminSecurity({ confirm }: { confirm: Confirm }) {
  const [summary, setSummary] = useState<SecuritySummary | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [status, setStatus] = useState("");
  const [working, setWorking] = useState(false);
  const [passkeyName, setPasskeyName] = useState("");
  const [totpSetup, setTotpSetup] = useState<{ secret: string; uri: string; qr: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [supportsPasskeys, setSupportsPasskeys] = useState(true);
  // A change waiting for "Confirm it’s you", rerun once the check passes.
  const [pending, setPending] = useState<{ task: () => Promise<Result | void>; done?: string } | null>(null);
  const [secret, setSecret] = useState("");

  useEffect(() => {
    setSupportsPasskeys(browserSupportsWebAuthn());
    fetch("/api/admin/security").then(async response => {
      if (!response.ok) throw new Error();
      setSummary(await response.json());
      setState("ready");
    }).catch(() => setState("error"));
  }, []);

  async function run(task: () => Promise<Result | void>, done?: string) {
    setWorking(true); setStatus("");
    try {
      const result = await task();
      if (result?.summary) setSummary(result.summary);
      if (result?.recoveryCodes) setCodes(result.recoveryCodes);
      if (done) setStatus(done);
    } catch (error) {
      if (error instanceof ConfirmNeeded) { setPending({ task, done }); return; }
      const cancelled = error instanceof WebAuthnError || (error as Error).name === "NotAllowedError";
      setStatus(cancelled ? "Cancelled. Nothing was changed." : (error as Error).message);
    } finally { setWorking(false); }
  }

  async function confirmed(check: () => Promise<unknown>) {
    const waiting = pending;
    setWorking(true); setStatus("");
    try {
      await check();
      setPending(null); setSecret("");
    } catch (error) {
      const cancelled = error instanceof WebAuthnError || (error as Error).name === "NotAllowedError";
      setStatus(cancelled ? "Cancelled. Nothing was changed." : (error as Error).message);
      setWorking(false);
      return;
    }
    setWorking(false);
    if (waiting) await run(waiting.task, waiting.done);
  }
  const confirmWithPasskey = () => confirmed(async () => {
    const optionsJSON = await post("/api/admin/security/confirm", { passkey: true });
    await post("/api/admin/security/confirm", { response: await startAuthentication({ optionsJSON }) });
  });
  const confirmWithSecret = (event: React.FormEvent) => {
    event.preventDefault();
    void confirmed(() => post("/api/admin/security/confirm", summary?.enabled ? { code: secret.trim() } : { password: secret }));
  };

  const addPasskey = () => run(async () => {
    const optionsJSON = await call({ action: "passkey-options" });
    const response = await startRegistration({ optionsJSON: optionsJSON as never });
    const result = await call({ action: "passkey-add", name: passkeyName, response });
    setPasskeyName("");
    return result;
  }, "Passkey added. You can now sign in with it.");

  const enableTotp = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const result = await call({ action: "totp-enable", code: totpCode });
      setTotpSetup(null); setTotpCode("");
      return result;
    }, "Authenticator app turned on.");
  };

  function download() {
    if (!codes) return;
    const text = `Fullframe Studio admin recovery codes\nEach code works once.\n\n${codes.join("\n")}\n`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = "fullframe-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  if (state === "loading") return <p role="status">Loading security settings…</p>;
  if (state === "error" || !summary) return <p role="status">Could not load security settings. Reload the page to try again.</p>;

  return <div className="admin-security" aria-busy={working}>
    <p className="admin-security-state" data-on={summary.enabled}>
      {summary.enabled
        ? "Two-step sign-in is on. Your password alone can no longer open the studio."
        : "Two-step sign-in is off. Anyone with your password can open the studio. Add a passkey or an authenticator app to protect it."}
    </p>
    {status && <p className="admin-status" role="status">{status}</p>}

    {pending && <section className="admin-panel admin-recovery" aria-labelledby="confirm-title">
      <h2 id="confirm-title">Confirm it’s you</h2>
      <p>Security changes need a fresh check. It lasts 10 minutes.</p>
      {summary.passkeys.length > 0 && supportsPasskeys && <div className="admin-security-actions">
        <button type="button" className="admin-primary" disabled={working} onClick={() => void confirmWithPasskey()}>Use a passkey</button>
      </div>}
      <form className="admin-security-add" onSubmit={confirmWithSecret}>
        <label className="admin-field">{summary.enabled ? (summary.totp ? "Or enter an authenticator or recovery code" : "Or enter a recovery code") : "Your admin password"}
          <input type={summary.enabled ? "text" : "password"} autoComplete={summary.enabled ? "one-time-code" : "current-password"}
            required autoFocus maxLength={summary.enabled ? 40 : 200} value={secret} onChange={event => setSecret(event.target.value)} />
        </label>
        <button disabled={working}>Confirm</button>
        <button type="button" onClick={() => { setPending(null); setSecret(""); setStatus("Cancelled. Nothing was changed."); }}>Cancel</button>
      </form>
    </section>}

    {codes && <section className="admin-panel admin-recovery" aria-labelledby="recovery-title">
      <h2 id="recovery-title">Save your recovery codes</h2>
      <p>If you lose your phone and passkeys, each code lets you sign in once with your password. They won’t be shown again.</p>
      <ol>{codes.map(code => <li key={code}><code>{code}</code></li>)}</ol>
      <div className="admin-security-actions">
        <button type="button" className="admin-primary" onClick={download}>Download codes</button>
        <button type="button" onClick={() => void navigator.clipboard.writeText(codes.join("\n")).then(() => setStatus("Codes copied."))}>Copy</button>
        <button type="button" onClick={() => setCodes(null)}>I’ve saved them</button>
      </div>
    </section>}

    <section className="admin-panel" aria-labelledby="passkeys-title">
      <h2 id="passkeys-title">Passkeys</h2>
      <p>Sign in with Face ID, Touch ID, Windows Hello or a security key, with no password needed. A passkey only works on this website’s address.</p>
      {summary.passkeys.length > 0 && <ul className="admin-security-list">
        {summary.passkeys.map(passkey => <li key={passkey.id}>
          <div><strong>{passkey.name}</strong>
            <small>Added {date(passkey.createdAt)}{passkey.lastUsedAt ? ` · Last used ${date(passkey.lastUsedAt)}` : " · Not used yet"}</small></div>
          <button type="button" disabled={working} onClick={() => confirm("Remove this passkey?",
            `“${passkey.name}” will no longer be able to sign in.${summary.passkeys.length === 1 && !summary.totp ? " This turns two-step sign-in off." : ""}`,
            "Remove passkey", () => void run(() => call({ action: "passkey-remove", id: passkey.id }), "Passkey removed."))}>Remove</button>
        </li>)}
      </ul>}
      {supportsPasskeys ? <div className="admin-security-add">
        <label className="admin-field">Name this passkey
          <input value={passkeyName} maxLength={60} placeholder="For example, MacBook or iPhone" onChange={event => setPasskeyName(event.target.value)} />
        </label>
        <button type="button" className="admin-primary" disabled={working} onClick={() => void addPasskey()}>Add a passkey</button>
      </div> : <p>This browser can’t create passkeys. Try Safari, Chrome, Edge or Firefox on an up-to-date device.</p>}
    </section>

    <section className="admin-panel" aria-labelledby="totp-title">
      <h2 id="totp-title">Authenticator app</h2>
      <p>After your password, enter a 6-digit code from Google Authenticator, 1Password, Authy or a similar app.</p>
      {summary.totp ? <div className="admin-security-actions">
        <span className="admin-security-on">On</span>
        <button type="button" disabled={working} onClick={() => confirm("Turn off the authenticator app?",
          summary.passkeys.length ? "You’ll still be able to sign in with your passkeys." : "This turns two-step sign-in off. Your password alone will open the studio.",
          "Turn off", () => void run(() => call({ action: "totp-disable" }), "Authenticator app turned off."))}>Turn off</button>
      </div> : totpSetup ? <form className="admin-totp-setup" onSubmit={enableTotp}>
        <div className="admin-totp-qr" dangerouslySetInnerHTML={{ __html: totpSetup.qr }} role="img" aria-label="QR code for your authenticator app" />
        <div>
          <p>1. Scan the QR code with your authenticator app. On this phone? <a href={totpSetup.uri}>Open the app</a>.</p>
          <p>Can’t scan? Enter this key: <code>{totpSetup.secret.match(/.{1,4}/g)?.join(" ")}</code></p>
          <label className="admin-field">2. Enter the 6-digit code it shows
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required maxLength={7}
              value={totpCode} onChange={event => setTotpCode(event.target.value)} />
          </label>
          <div className="admin-security-actions">
            <button className="admin-primary" disabled={working}>Turn on</button>
            <button type="button" onClick={() => { setTotpSetup(null); setTotpCode(""); }}>Cancel</button>
          </div>
        </div>
      </form> : <button type="button" className="admin-primary" disabled={working} onClick={() => void run(async () => {
        setTotpSetup(await call({ action: "totp-start" }) as unknown as { secret: string; uri: string; qr: string });
      })}>Set up authenticator app</button>}
    </section>

    {summary.enabled && <section className="admin-panel" aria-labelledby="codes-title">
      <h2 id="codes-title">Recovery codes</h2>
      <p>{summary.recoveryCodesLeft} of 10 codes left. Each one works once, in place of your authenticator code.</p>
      <button type="button" disabled={working} onClick={() => confirm("Create new recovery codes?",
        "Your current codes will stop working.", "Create new codes",
        () => void run(() => call({ action: "recovery-codes" }), "New recovery codes created."))}>Create new codes</button>
    </section>}
  </div>;
}
