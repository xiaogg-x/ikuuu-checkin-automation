import fs from "node:fs";
import { chromium } from "playwright-core";
import { authDir, profileDir } from "./config.mjs";

function commonLaunchOptions(headless) {
  return {
    headless,
    viewport: { width: 1366, height: 900 },
    args: ["--no-sandbox"]
  };
}

export async function launchIkuuuBrowser({ headless }) {
  fs.mkdirSync(authDir, { recursive: true });

  const candidates = [
    { executablePath: "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" },
    { executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" },
    { executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" },
    { executablePath: "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" },
    { channel: "msedge" },
    { channel: "chrome" }
  ];

  const errors = [];
  for (const candidate of candidates) {
    try {
      return await chromium.launchPersistentContext(profileDir, {
        ...commonLaunchOptions(headless),
        ...candidate
      });
    } catch (error) {
      const label = candidate.channel || candidate.executablePath;
      errors.push(`${label}: ${error.message}`);
    }
  }

  throw new Error(
    [
      "Could not launch Microsoft Edge or Chrome through Playwright.",
      "Install Microsoft Edge or Google Chrome, then run this command again.",
      ...errors.map((line) => `- ${line}`)
    ].join("\n")
  );
}
