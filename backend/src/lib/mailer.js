// Sends emails over HTTPS (the free Render plan blocks the normal SMTP ports).
// MAIL_SCRIPT_URL is a small Google Apps Script web app that sends the email from
// the Gmail account that owns it; MAIL_SCRIPT_SECRET must match the one in the script.
const SENDER_NAME = 'UNIPVC Share';
const TIMEOUT_MS = 15_000;

// sendMail({ to, subject, text }): throws when the email could not be sent.
export async function sendMail({ to, subject, text }) {
  const { MAIL_SCRIPT_URL, MAIL_SCRIPT_SECRET, RENDER, NODE_ENV } = process.env;

  if (!MAIL_SCRIPT_URL) {
    // Local development without the script: show the email in the terminal.
    // Render sets RENDER=true, so the published site never ends up here silently.
    if (RENDER || NODE_ENV === 'production') throw new Error('No email service configured');
    console.log(`[email not sent, no service configured] to ${to}: ${subject}\n${text}`);
    return;
  }

  const res = await fetch(MAIL_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: MAIL_SCRIPT_SECRET, name: SENDER_NAME, to, subject, text }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // Apps Script always answers 200, so the script reports the result in the body.
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(`The mail script refused the email: ${data?.error ?? res.status}`);
}
