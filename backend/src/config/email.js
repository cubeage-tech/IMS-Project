
import "dotenv/config";
import nodemailer from "nodemailer";

const emailProvider = (process.env.EMAIL_PROVIDER || "gmail")
  .trim()
  .toLowerCase();

if (!["gmail", "brevo"].includes(emailProvider)) {
  throw new Error('EMAIL_PROVIDER must be either "gmail" or "brevo".');
}

const transporter =
  emailProvider === "gmail"
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      })
    : null;

export { emailProvider };
export default transporter;
