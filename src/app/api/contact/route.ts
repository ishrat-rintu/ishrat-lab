import nodemailer from "nodemailer";
import { NextResponse } from "next/server";

// Keep these in step with the maxLength attributes on the contact form.
const MAX_LENGTH = { name: 120, email: 254, message: 5000 };
// Exactly one address: no spaces, lists or display names.
const EMAIL_PATTERN = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;

const readText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const fail = (error: string, status: number, code?: string) =>
  NextResponse.json({ error, code }, { status });

export async function POST(request: Request) {
  // Another website cannot send this content type from a visitor's browser
  // without a CORS preflight, which fails here. Plain form posts are refused.
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return fail("Send the message as JSON.", 415);

  const body = await request.json().catch(() => null);
  const name = readText(body?.name);
  const email = readText(body?.email);
  const message = readText(body?.message);

  // Hidden field that only automated form fillers complete. It is rejected
  // openly, never answered with a pretend success.
  if (readText(body?.referral_code)) {
    return fail("Your message could not be sent. Please email instead.", 400);
  }

  if (!name || !email || !message) {
    return fail("Name, email, and message are required.", 400);
  }

  if (
    name.length > MAX_LENGTH.name ||
    email.length > MAX_LENGTH.email ||
    message.length > MAX_LENGTH.message
  ) {
    return fail("One of the fields is too long.", 400);
  }

  if (!EMAIL_PATTERN.test(email)) {
    return fail("Please enter a valid email address.", 400);
  }

  const emailHost = process.env.EMAIL_HOST;
  const emailPort = Number(process.env.EMAIL_PORT || "587");
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_PASSWORD;
  const emailFrom = process.env.EMAIL_FROM;

  if (!emailHost || !emailUser || !emailPassword || !emailFrom) {
    console.error("Contact form: EMAIL_* environment variables are missing.");
    // The form reads this code and offers a mailto: link instead.
    return fail("Email service is not configured on the server.", 503, "not_configured");
  }

  try {
    const transporter = nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: emailPort === 465,
      auth: {
        user: emailUser,
        pass: emailPassword,
      },
    });

    await transporter.sendMail({
      from: emailFrom,
      to: "ishratjahanrintu72@gmail.com",
      replyTo: email,
      subject: `Portfolio Contact: ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>New Portfolio Message</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Message:</strong></p>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      `,
      text: `New Portfolio Message\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact form: sending failed.", error);
    return fail("Failed to send email.", 500);
  }
}
