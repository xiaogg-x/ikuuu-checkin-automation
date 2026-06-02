import { cookiesPath, loadCookies } from "./cookies.mjs";

const cookies = loadCookies();

if (!cookies.length) {
  console.error(`No cookies found at ${cookiesPath}`);
  process.exit(1);
}

console.log(`Loaded ${cookies.length} cookies from ${cookiesPath}`);
