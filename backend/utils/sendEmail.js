/**
 * Single-provider email helper using the Resend HTTPS API (works on Render free tier
 * where outbound SMTP ports are blocked). Swap the fetch body here if changing provider.
 *
 * Reads RESEND_API_KEY and MAIL_FROM from process.env. Never logs secrets or passwords.
 */
export async function sendEmail({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[VYNEX email skipped - RESEND_API_KEY/MAIL_FROM not set] To: ${to} | Subject: ${subject}`);
    }
    return { sent: false, skipped: true };
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      text,
      html
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Email provider rejected request (${response.status})${errText ? ': ' + errText.slice(0, 120) : ''}`);
  }

  return { sent: true };
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendTemporaryPasswordEmail(to, tempPassword) {
  const frontendUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim();
  const signInUrl = `${frontendUrl}/sign-in`;

  return sendEmail({
    to,
    subject: 'Your VYNEX temporary password (valid for 24 hours)',
    text:
      `Welcome to VYNEX. Use this temporary password to sign in with your organization email.\n\n` +
      `Temporary password: ${tempPassword}\n\n` +
      `Important:\n` +
      `- This temporary password is valid for 24 hours only.\n` +
      `- Upon entering the home page, you must set your own permanent password.\n` +
      `- If you do not change it within 24 hours, it expires and you must contact administration.\n\n` +
      `Sign in at: ${signInUrl}`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;color:#0b122c;padding:24px;border:1px solid #e6ebf4;border-radius:12px">
      <h2 style="margin:0 0 10px;color:#2553ec">VYNEX</h2>
      <p style="font-size:14px;line-height:1.55;margin:0 0 14px">Use this temporary password to sign in with your organization email. It is valid for <strong>24 hours only</strong>.</p>
      <div style="background:#f3f5fa;border:1px solid #d8e0ee;border-radius:10px;padding:14px;text-align:center;font-family:ui-monospace,Menlo,monospace;font-size:20px;font-weight:700;letter-spacing:0.12em;margin:0 0 16px">${escapeHtml(tempPassword)}</div>
      <p style="font-size:13px;line-height:1.5;color:#4e5d7c;margin:0 0 16px">Immediately upon entering the home page, you will be prompted to set your own permanent password. If it expires after 24 hours without being changed, you cannot generate another one and must contact administration.</p>
      <p style="margin:0"><a href="${escapeHtml(signInUrl)}" style="display:inline-block;background:#2553ec;color:#ffffff;padding:11px 20px;border-radius:9px;text-decoration:none;font-weight:600;font-size:14px">Sign in to VYNEX</a></p>
    </div>`
  });
}

export async function sendMeetingInviteEmail({ to, meetingTitle, hostName, scheduledText, joinUrl, heading = 'You are invited to a VYNEX meeting' }) {
  return sendEmail({
    to,
    subject: `${meetingTitle} — VYNEX meeting`,
    text: `${heading}\n\nMeeting: ${meetingTitle}\nHost: ${hostName}\nWhen: ${scheduledText}\nJoin: ${joinUrl}`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;color:#0b122c;padding:24px;border:1px solid #e6ebf4;border-radius:12px">
      <h2 style="margin:0 0 8px;color:#2553ec">VYNEX</h2>
      <p style="font-size:15px;font-weight:700;margin:0 0 12px">${escapeHtml(heading)}</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 18px">
        <strong>Meeting:</strong> ${escapeHtml(meetingTitle)}<br/>
        <strong>Host:</strong> ${escapeHtml(hostName)}<br/>
        <strong>When:</strong> ${escapeHtml(scheduledText)}
      </p>
      <p style="margin:0"><a href="${escapeHtml(joinUrl)}" style="display:inline-block;background:#2553ec;color:#ffffff;padding:11px 20px;border-radius:9px;text-decoration:none;font-weight:600;font-size:14px">Join Meeting</a></p>
    </div>`
  });
}
