import fs from "node:fs";
import path from "node:path";
import { authDir } from "./config.mjs";

export const cookiesPath = path.join(authDir, "ikuuu-cookies.json");

function normalizeSameSite(value) {
  if (!value) return undefined;
  const normalized = String(value).toLowerCase();
  if (normalized === "strict") return "Strict";
  if (normalized === "lax") return "Lax";
  if (
    normalized === "none" ||
    normalized === "no_restriction" ||
    normalized === "no_restrictions"
  ) {
    return "None";
  }
  return undefined;
}

export function loadCookies() {
  if (!fs.existsSync(cookiesPath)) return [];

  const parsed = JSON.parse(fs.readFileSync(cookiesPath, "utf8"));
  const source = Array.isArray(parsed) ? parsed : parsed.cookies;
  if (!Array.isArray(source)) {
    throw new Error(`${cookiesPath} must contain a cookie array or an object with a cookies array.`);
  }

  return source
    .filter((cookie) => cookie && cookie.name && typeof cookie.value === "string")
    .map((cookie) => {
      const normalized = {
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain || ".ikuuu.win",
        path: cookie.path || "/",
        httpOnly: Boolean(cookie.httpOnly),
        secure: Boolean(cookie.secure)
      };

      const expires = cookie.expires ?? cookie.expirationDate ?? cookie.expiry;
      if (expires && Number(expires) > 0) normalized.expires = Number(expires);

      const sameSite = normalizeSameSite(cookie.sameSite);
      if (sameSite) normalized.sameSite = sameSite;

      if (!normalized.domain && cookie.url) normalized.url = cookie.url;
      if (!normalized.domain && !normalized.url) normalized.url = "https://ikuuu.win";

      return normalized;
    });
}

export async function addCookiesIfPresent(context) {
  const cookies = loadCookies();
  if (!cookies.length) return 0;
  await context.addCookies(cookies);
  return cookies.length;
}
