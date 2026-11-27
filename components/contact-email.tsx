"use client";

import { useState } from "react";

export function ContactEmail({ email }: { email: string }) {
  const [status, setStatus] = useState("");
  return <div className="studio-contact-email">
    <a href={`mailto:${email}`}>{email}</a>
    <button className="studio-pill" type="button" onClick={async () => {
      try {
        await navigator.clipboard.writeText(email);
        setStatus("Email copied");
      } catch {
        setStatus("Select the email address to copy it.");
      }
    }}>Copy email</button>
    <span role="status">{status}</span>
  </div>;
}
