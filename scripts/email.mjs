import nodemailer from "nodemailer";
import { assertEmailConfig } from "./config.mjs";

export async function sendEmail(config, { subject, text }) {
  assertEmailConfig(config);

  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass
    }
  });

  await transport.sendMail({
    from: config.smtp.from,
    to: config.checkinTo,
    subject,
    text
  });
}

export function nowInShanghai() {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(new Date());
}
