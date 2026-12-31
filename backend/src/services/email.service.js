import transporter, { emailProvider } from "../config/email.js";

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const sendEmail = async ({ to, subject, text, html }) => {
  if (emailProvider === "gmail") {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !transporter) {
      throw new Error("Gmail email configuration is missing");
    }

    return transporter.sendMail({
      from: `"IMS Support" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      ...(text !== undefined ? { text } : {}),
      ...(html !== undefined ? { html } : {}),
    });
  }

  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo email configuration is missing");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: "IMS Support", email: senderEmail },
      to: [{ email: to }],
      subject,
      ...(text !== undefined ? { textContent: text } : {}),
      ...(html !== undefined ? { htmlContent: html } : {}),
    }),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Brevo email request failed with status ${response.status}: ${responseText}`
    );
  }

  const result = responseText ? JSON.parse(responseText) : {};

  return {
    messageId: result.messageId,
    accepted: [to],
    rejected: [],
    response: `Brevo accepted the email request (HTTP ${response.status})`,
  };
};

export const sendStudentCredentials = async ({
  email,
  name,
  password,
}) => {
  await sendEmail({
    to: email,
    subject: "Your IMS Student Account Credentials",
    html: `
      <h2>Welcome to IMS, ${name}!</h2>

      <p>Your student account has been successfully created or approved.</p>

      <h3>Your Login Credentials</h3>

      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Password:</strong> ${password}</p>

      <p>You can now log in to the Internship Management System.</p>

      <p>Please keep your login credentials secure.</p>

      <br />
      <p>Regards,<br />IMS Team</p>
    `,
  });
};

export const sendCollegeCoordinatorInvitation = async ({
  email,
  collegeName,
  rawToken,
  expiresAt,
}) => {
  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

  if (!frontendUrl) {
    throw new Error("Frontend URL is not configured");
  }

  const safeCollegeName = String(collegeName).replace(/[\r\n]+/g, " ").trim();
  const invitationUrl = `${frontendUrl}/accept-college-invitation#token=${encodeURIComponent(rawToken)}`;
  const expiresAtText = new Date(expiresAt).toUTCString();

  const mailInfo = await sendEmail({
    to: email,
    subject: `College Coordinator invitation for ${safeCollegeName}`,
    text: [
      "Hello,",
      "",
      `You have been invited to register as a College Coordinator for ${safeCollegeName}.`,
      `Accept the invitation: ${invitationUrl}`,
      `This invitation expires at ${expiresAtText}.`,
      "",
      "Regards,",
      "IMS Team",
    ].join("\n"),
    html: `
      <h2>College Coordinator invitation</h2>
      <p>Hello,</p>
      <p>You have been invited to register as a College Coordinator for
        <strong>${escapeHtml(safeCollegeName)}</strong>.</p>
      <p>
        <a href="${escapeHtml(invitationUrl)}">Accept your invitation</a>
      </p>
      <p>This invitation expires at ${escapeHtml(expiresAtText)}.</p>
      <p>Regards,<br />IMS Team</p>
    `,
  });
  console.log("College Coordinator invitation email result:", {
    messageId: mailInfo.messageId,
    acceptedCount: mailInfo.accepted?.length ?? 0,
    rejectedCount: mailInfo.rejected?.length ?? 0,
    response: mailInfo.response,
  });
};
