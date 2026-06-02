import { getConfig } from "./config.mjs";
import { launchIkuuuBrowser } from "./browser.mjs";
import { addCookiesIfPresent } from "./cookies.mjs";
import { nowInShanghai, sendEmail } from "./email.mjs";

const config = getConfig();
const CHECKIN_TEXT = "\u7b7e\u5230";
const CLOSE_TEXT = "\u5173\u95ed";
const CONFIRM_TEXT = "\u786e\u5b9a";
const OK_TEXT = "\u77e5\u9053\u4e86";
const ALREADY_CHECKED_IN_PATTERN =
  /\u5df2.*\u7b7e|\u4eca\u65e5.*\u7b7e|\u7b7e.*\u8fc7|\u660e\u65e5\u518d\u6765|\u5df2.*\u5b8c\u6210|\u5df2.*\u9886\u53d6|\u6d41\u91cf.*\u5df2.*\u9886\u53d6|\u5df2.*\u83b7\u5f97|\u83b7\u5f97.*\u6d41\u91cf|checked in|already/i;
const CHECKIN_RESPONSE_PATTERN = /checkin|\u7b7e\u5230/i;

async function isLoggedOut(page) {
  const url = page.url();
  if (/\/auth\/login|\/login|signin/i.test(url)) return true;

  const loginHints = await page
    .locator('input[type="password"], input[name*="pass" i]')
    .count()
    .catch(() => 0);
  return loginHints > 0;
}

async function getVisibleText(locator) {
  const count = await locator.count().catch(() => 0);
  for (let i = 0; i < count; i += 1) {
    const item = locator.nth(i);
    if (await item.isVisible().catch(() => false)) {
      const text = await item.innerText().catch(() => "");
      if (text.trim()) return text.trim();
    }
  }
  return "";
}

async function findCheckinTarget(page) {
  const selectors = [
    `button:has-text("${CHECKIN_TEXT}")`,
    `a:has-text("${CHECKIN_TEXT}")`,
    `.btn:has-text("${CHECKIN_TEXT}")`,
    `[role="button"]:has-text("${CHECKIN_TEXT}")`,
    'button[id*="checkin" i]',
    'a[id*="checkin" i]',
    '[role="button"][id*="checkin" i]',
    'button[class*="checkin" i]',
    'a[class*="checkin" i]',
    '[role="button"][class*="checkin" i]',
    '[onclick*="checkin" i]',
    '[href*="checkin" i]',
    "#checkin",
    '[id*="checkin" i]',
    '[class*="checkin" i]',
    'button[onclick*="checkin" i]',
    'a[onclick*="checkin" i]',
    '[role="button"][onclick*="checkin" i]'
  ];

  for (const selector of selectors) {
    const locator = page.locator(selector);
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < count; i += 1) {
      const item = locator.nth(i);
      if (!(await item.isVisible().catch(() => false))) continue;
      const text = await item.innerText().catch(() => "");
      const info = await describeElement(item);
      if (!looksClickableForCheckin(info, text)) continue;
      return { locator: item, text: text.trim(), selector };
    }
  }

  return null;
}

async function describeElement(locator) {
  return locator
    .evaluate((element) => ({
      tag: element.tagName.toLowerCase(),
      role: element.getAttribute("role") || "",
      id: element.id || "",
      className: typeof element.className === "string" ? element.className : "",
      href: element.getAttribute("href") || "",
      onclick: element.getAttribute("onclick") || "",
      disabled:
        element.matches(":disabled,[disabled]") ||
        element.getAttribute("aria-disabled") === "true"
    }))
    .catch(() => null);
}

function looksClickableForCheckin(info, text) {
  if (!info || info.disabled) return false;

  const haystack = `${info.id} ${info.className} ${info.href} ${info.onclick} ${text}`.toLowerCase();
  if (/\bbreadcrumb\b/.test(info.className) || info.id === "checkin-div") return false;
  if (ALREADY_CHECKED_IN_PATTERN.test(text)) return true;
  if (info.tag === "button" || info.tag === "a" || info.role === "button") return true;
  if (info.onclick || info.href.startsWith("javascript:")) return true;
  if (info.id.toLowerCase() === "checkin") return true;
  if (/\bbtn\b|button|click|checkin|check-in/.test(haystack) && text.includes(CHECKIN_TEXT)) {
    return true;
  }

  return false;
}

async function describeCheckinCandidates(page) {
  return page
    .evaluate(() => {
      const matches = [];
      const selector = [
        "[id*='checkin' i]",
        "[class*='checkin' i]",
        "[onclick*='checkin' i]",
        "[href*='checkin' i]",
        "button",
        "a",
        "[role='button']"
      ].join(",");

      for (const element of document.querySelectorAll(selector)) {
        const text = (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
        const joined = [
          element.id,
          typeof element.className === "string" ? element.className : "",
          element.getAttribute("onclick") || "",
          element.getAttribute("href") || "",
          text
        ].join(" ");

        if (!/checkin|sign|\u7b7e|\u9886\u53d6|\u6d41\u91cf/i.test(joined)) continue;

        matches.push({
          tag: element.tagName.toLowerCase(),
          id: element.id || "",
          className: typeof element.className === "string" ? element.className : "",
          role: element.getAttribute("role") || "",
          href: element.getAttribute("href") || "",
          onclick: element.getAttribute("onclick") || "",
          text: text.slice(0, 120),
          visible: Boolean(element.offsetWidth || element.offsetHeight || element.getClientRects().length)
        });
        if (matches.length >= 12) break;
      }
      return matches;
    })
    .then((matches) => {
      if (!matches.length) return "No check-in-like elements were found.";
      return matches
        .map(
          (item, index) =>
            `${index + 1}. <${item.tag}> id="${item.id}" class="${item.className}" role="${item.role}" visible=${item.visible} text="${item.text}" href="${item.href}" onclick="${item.onclick}"`
        )
        .join("\n");
    })
    .catch(() => "Could not collect check-in candidate diagnostics.");
}

async function clickFirstVisible(page, selectors, timeout = 2000) {
  for (const selector of selectors) {
    const locator = page.locator(selector);
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < count; i += 1) {
      const item = locator.nth(i);
      if (!(await item.isVisible().catch(() => false))) continue;
      await item.click({ timeout }).catch(() => {});
      await page.waitForTimeout(500);
      return true;
    }
  }
  return false;
}

async function forceRemoveBlockingPopups(page) {
  await page.evaluate(() => {
    for (const selector of [".modal.show", "[role='dialog'][aria-modal='true']", ".modal-backdrop"]) {
      for (const element of document.querySelectorAll(selector)) {
        element.remove();
      }
    }
    document.body.classList.remove("modal-open");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
  });
}

async function dismissBlockingPopups(page) {
  await page.waitForTimeout(1000);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const visibleModalCount = await page.locator(".modal.show, [role='dialog'][aria-modal='true']").count();
    if (!visibleModalCount) return;

    const clicked = await clickFirstVisible(page, [
      "#popup-ann-modal button[data-bs-dismiss='modal']",
      "#popup-ann-modal button[data-dismiss='modal']",
      "#popup-ann-modal .btn-close",
      "#popup-ann-modal .close",
      `#popup-ann-modal button:has-text("${CLOSE_TEXT}")`,
      `#popup-ann-modal button:has-text("${CONFIRM_TEXT}")`,
      `#popup-ann-modal button:has-text("${OK_TEXT}")`,
      ".modal.show button[data-bs-dismiss='modal']",
      ".modal.show button[data-dismiss='modal']",
      ".modal.show .btn-close",
      ".modal.show .close",
      `.modal.show button:has-text("${CLOSE_TEXT}")`,
      `.modal.show button:has-text("${CONFIRM_TEXT}")`,
      `.modal.show button:has-text("${OK_TEXT}")`,
      '.modal.show button:has-text("OK")',
      '.modal.show button:has-text("Close")'
    ]);

    if (!clicked) {
      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(500);
    }
  }

  const stillBlocked = await page.locator(".modal.show, [role='dialog'][aria-modal='true']").count();
  if (stillBlocked) await forceRemoveBlockingPopups(page).catch(() => {});
}

async function clickCheckin(page, target) {
  try {
    await target.locator.click({ timeout: 10_000 });
  } catch (error) {
    if (!/intercepts pointer events|popup-ann-modal|modal/i.test(error.message || "")) {
      throw error;
    }
    await dismissBlockingPopups(page);
    await target.locator.click({ timeout: 10_000 });
  }
}

async function collectResultText(page, responseText, dialogMessages) {
  const selectors = [
    ".swal2-html-container",
    ".sweet-alert",
    ".toast",
    ".modal",
    ".alert",
    "#msg"
  ];

  const snippets = [];
  if (responseText) snippets.push(responseText);
  for (const message of dialogMessages) snippets.push(message);

  for (const selector of selectors) {
    const text = await getVisibleText(page.locator(selector));
    if (text) snippets.push(text);
  }

  return snippets
    .join("\n\n")
    .replace(/\s+\n/g, "\n")
    .trim()
    .slice(0, 2000);
}

async function runCheckin() {
  const context = await launchIkuuuBrowser({ headless: config.headless });
  const page = context.pages()[0] || (await context.newPage());
  const dialogMessages = [];

  page.on("dialog", async (dialog) => {
    dialogMessages.push(dialog.message());
    await dialog.accept().catch(() => {});
  });

  try {
    const cookieCount = await addCookiesIfPresent(context);
    if (cookieCount) console.log(`Loaded ${cookieCount} cookies from .auth/ikuuu-cookies.json`);

    await page.goto(config.checkinUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
    await dismissBlockingPopups(page);

    if (await isLoggedOut(page)) {
      throw new Error("Login session is missing or expired. Refresh `.auth/ikuuu-cookies.json` and try again.");
    }

    const target = await findCheckinTarget(page);
    if (!target) {
      const alreadyText = await getVisibleText(page.locator("body")).catch(() => "");
      if (ALREADY_CHECKED_IN_PATTERN.test(alreadyText)) {
        return {
          ok: true,
          status: "Already checked in",
          detail: "The page indicates today's check-in is already complete.",
          url: page.url()
        };
      }
      const candidates = await describeCheckinCandidates(page);
      throw new Error(
        [
          "Could not find a visible check-in button on the user page.",
          "",
          "Check-in candidate diagnostics:",
          candidates
        ].join("\n")
      );
    }

    if (ALREADY_CHECKED_IN_PATTERN.test(target.text)) {
      return {
        ok: true,
        status: "Already checked in",
        detail: target.text,
        url: page.url()
      };
    }

    const responsePromise = page
      .waitForResponse((response) => CHECKIN_RESPONSE_PATTERN.test(response.url()), { timeout: 10_000 })
      .catch(() => null);

    await clickCheckin(page, target);
    const response = await responsePromise;
    await page.waitForTimeout(2500);

    let responseText = "";
    if (response) {
      responseText = await response.text().catch(() => "");
      responseText = responseText.slice(0, 2000);
    }

    const detail = await collectResultText(page, responseText, dialogMessages);
    return {
      ok: true,
      status: "Clicked check-in button",
      detail: detail || `Clicked selector: ${target.selector}`,
      url: page.url()
    };
  } finally {
    await context.close().catch(() => {});
  }
}

const timestamp = nowInShanghai();
let result;

try {
  result = await runCheckin();
} catch (error) {
  result = {
    ok: false,
    status: "Check-in failed",
    detail: error.stack || error.message,
    url: config.checkinUrl
  };
}

const zhStatus = result.ok ? "\u6210\u529f" : "\u5931\u8d25";
const subject = `iKuuu \u7b7e\u5230${zhStatus} - ${timestamp}`;
const text = [
  `iKuuu \u7b7e\u5230\u7ed3\u679c\uff1a${zhStatus}`,
  `\u72b6\u6001\uff1a${result.status}`,
  `\u65f6\u95f4\uff1a${timestamp}`,
  `\u9875\u9762\uff1a${result.url}`,
  "",
  "\u8be6\u60c5\uff1a",
  result.detail || "\u65e0",
  "",
  "----- English / raw result -----",
  `Status: ${result.status}`,
  `Time: ${timestamp}`,
  `Page: ${result.url}`,
  "",
  "Details:",
  result.detail || "(none)"
].join("\n");

console.log(text);

try {
  await sendEmail(config, { subject, text });
  console.log("Result email sent.");
} catch (emailError) {
  console.error("Failed to send result email.");
  console.error(emailError.stack || emailError.message);
  if (result.ok) process.exitCode = 1;
}

if (!result.ok) process.exitCode = 1;
