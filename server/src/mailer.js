import nodemailer from 'nodemailer';

/**
 * Sends initial login credentials when SMTP is configured.
 * Never throws so employee creation still succeeds without an email server.
 */
export async function sendCredentialsEmail({ to, fullName, temporaryPassword }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return { sent: false, reason: 'SMTP not configured' };
  }

  try {
    const port = Number(SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });

    const loginUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    await transporter.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to,
      subject: 'Your LessTaxi HR Account Credentials',
      text: [
        `Hello ${fullName},`,
        '',
        'Your LessTaxi HR account has been created.',
        `Login URL: ${loginUrl}/login`,
        `Email: ${to}`,
        `Temporary Password: ${temporaryPassword}`,
        '',
        'You will be required to change this temporary password on your first login.',
      ].join('\n'),
    });
    return { sent: true };
  } catch (err) {
    console.error('Credential email delivery failed:', err.message);
    return { sent: false, reason: err.message };
  }
}
