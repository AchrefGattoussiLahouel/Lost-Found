import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const send = async ({ to, subject, text, html }) => {
  const { error } = await resend.emails.send({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });
  if (error) throw new Error(error.message);
};

export const sendVerificationEmail = (to, firstName, token) => {
  const link = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  return send({
    to,
    subject: "Verify your email",
    text: `Hi ${firstName},\n\nConfirm your email: ${link}\n\nThis link expires in 24 hours.`,
    html: `<p>Hi ${firstName},</p><p><a href="${link}">Confirm your email</a></p><p>This link expires in 24 hours.</p>`,
  });
};

export const sendPasswordResetEmail = (to, firstName, token) => {
  const link = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  return send({
    to,
    subject: "Reset your password",
    text: `Hi ${firstName},\n\nReset your password: ${link}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
    html: `<p>Hi ${firstName},</p><p><a href="${link}">Reset your password</a></p><p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>`,
  });
};