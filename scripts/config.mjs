import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, "..");
export const authDir = path.join(rootDir, ".auth");
export const profileDir = path.join(authDir, "ikuuu-profile");
export const storageStatePath = path.join(authDir, "storage-state.json");

export function loadEnv() {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) {
    return { ...process.env };
  }

  const file = fs.readFileSync(envPath, "utf8");
  const parsed = {};

  for (const rawLine of file.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;

    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }

  return { ...parsed, ...process.env };
}

export function getConfig() {
  const env = loadEnv();
  return {
    checkinUrl: env.CHECKIN_URL || "https://ikuuu.win/user",
    checkinTo: env.CHECKIN_TO || env.SMTP_USER,
    headless: String(env.HEADLESS ?? "true").toLowerCase() !== "false",
    smtp: {
      host: env.SMTP_HOST || "smtp.163.com",
      port: Number(env.SMTP_PORT || 465),
      secure: String(env.SMTP_SECURE ?? "true").toLowerCase() !== "false",
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM || env.SMTP_USER
    }
  };
}

export function assertEmailConfig(config) {
  const missing = [];
  if (!config.smtp.host) missing.push("SMTP_HOST");
  if (!config.smtp.port) missing.push("SMTP_PORT");
  if (!config.smtp.user) missing.push("SMTP_USER");
  if (!config.smtp.pass) missing.push("SMTP_PASS");
  if (!config.smtp.from) missing.push("SMTP_FROM");
  if (!config.checkinTo) missing.push("CHECKIN_TO");

  if (missing.length) {
    throw new Error(`Missing email configuration: ${missing.join(", ")}`);
  }
}
