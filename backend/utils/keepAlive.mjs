// utils/keepAlive.mjs

const DEFAULT_INTERVAL_MS = 5 * 60 * 1000;
const MIN_INTERVAL_MS = 60 * 1000;
const DEFAULT_TIMEOUT_MS = 10 * 1000;
const ACTIVE_HOURS_REGEX = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/;

const LOCALHOST_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
  "0.0.0.0",
]);

function toPositiveInt(value, fallback, minValue = 1) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < minValue) {
    return fallback;
  }
  return parsed;
}

export function isValidTimezone(timeZone) {
  if (!timeZone || typeof timeZone !== "string") {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimezone(rawTimezone, logger = console) {
  const candidate = typeof rawTimezone === "string" ? rawTimezone.trim() : "";
  if (!candidate) {
    return "UTC";
  }
  if (isValidTimezone(candidate)) {
    return candidate;
  }
  logger.warn(
    `KEEP_ALIVE_INVALID_TIMEZONE: "${candidate}" is invalid; falling back to UTC.`,
  );
  return "UTC";
}

export function parseActiveHours(rawHours, logger = console) {
  const value = typeof rawHours === "string" ? rawHours.trim() : "";
  if (!value || value === "*") {
    return null;
  }

  const match = ACTIVE_HOURS_REGEX.exec(value);
  if (!match) {
    logger.warn(
      `KEEP_ALIVE_INVALID_ACTIVE_HOURS: "${value}" must look like HH:MM-HH:MM; treating as always active.`,
    );
    return null;
  }

  const startHour = Number(match[1]);
  const startMinute = Number(match[2]);
  const endHour = Number(match[3]);
  const endMinute = Number(match[4]);

  const validHour = (h) => h >= 0 && h <= 23;
  const validMinute = (m) => m >= 0 && m <= 59;

  if (
    !validHour(startHour) ||
    !validMinute(startMinute) ||
    !validHour(endHour) ||
    !validMinute(endMinute)
  ) {
    logger.warn(
      `KEEP_ALIVE_INVALID_ACTIVE_HOURS: "${value}" out of 24h bounds; treating as always active.`,
    );
    return null;
  }

  return {
    startMinutes: startHour * 60 + startMinute,
    endMinutes: endHour * 60 + endMinute,
  };
}

export function getMinutesInTimezone(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hourPart = parts.find((p) => p.type === "hour")?.value ?? "0";
  const minutePart = parts.find((p) => p.type === "minute")?.value ?? "0";

  const hour = Number(hourPart) % 24;
  const minute = Number(minutePart);
  return hour * 60 + minute;
}

export function isWithinActiveHours(
  now = new Date(),
  rawActiveHours = process.env.ACTIVE_HOURS,
  rawTimezone = process.env.ACTIVE_TIMEZONE,
  logger = console,
) {
  const window = parseActiveHours(rawActiveHours, logger);
  if (!window) {
    return true;
  }

  const timeZone = resolveTimezone(rawTimezone, logger);
  const currentMinutes = getMinutesInTimezone(now, timeZone);

  if (window.startMinutes === window.endMinutes) {
    return true;
  }

  if (window.startMinutes < window.endMinutes) {
    return (
      currentMinutes >= window.startMinutes &&
      currentMinutes < window.endMinutes
    );
  }

  // Overnight wrap-around window such as 22:00-06:00.
  return (
    currentMinutes >= window.startMinutes || currentMinutes < window.endMinutes
  );
}

export function isDisallowedProductionHealthUrl(rawUrl, isProduction) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return "Health URL is empty";
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return "Health URL is malformed";
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return `Unsupported health URL protocol: ${parsed.protocol}`;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isProduction && LOCALHOST_HOSTNAMES.has(hostname)) {
    return `Localhost health URL "${hostname}" is not allowed in production`;
  }

  return null;
}

export async function pingHealthTarget({
  name,
  url,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  isProduction = process.env.NODE_ENV === "production",
  fetchFn = fetch,
  logger = console,
}) {
  const invalidReason = isDisallowedProductionHealthUrl(url, isProduction);
  if (invalidReason) {
    logger.warn(`KEEP_ALIVE_SKIPPED name=${name} reason="${invalidReason}"`);
    return {
      name,
      ok: false,
      skipped: true,
      status: null,
      error: invalidReason,
      durationMs: 0,
    };
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(url.trim(), {
      method: "GET",
      headers: {
        "User-Agent": "ReLeaf-KeepAlive/1.0",
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    const durationMs = Date.now() - startedAt;

    if (!response.ok) {
      logger.warn(
        `KEEP_ALIVE_PING_FAILED name=${name} status=${response.status} durationMs=${durationMs}`,
      );
      return {
        name,
        ok: false,
        skipped: false,
        status: response.status,
        error: `HTTP ${response.status}`,
        durationMs,
      };
    }

    logger.info(
      `KEEP_ALIVE_PING_OK name=${name} status=${response.status} durationMs=${durationMs}`,
    );
    return {
      name,
      ok: true,
      skipped: false,
      status: response.status,
      error: null,
      durationMs,
    };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const message =
      err?.name === "AbortError"
        ? `Timed out after ${timeoutMs}ms`
        : err?.message || "Unknown network error";

    logger.error(
      `KEEP_ALIVE_PING_FAILED name=${name} durationMs=${durationMs} error="${message}"`,
    );

    return {
      name,
      ok: false,
      skipped: false,
      status: null,
      error: message,
      durationMs,
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function runKeepAliveTick({
  backendHealthUrl = process.env.BACKEND_HEALTH_URL,
  aiHealthUrl = process.env.AI_HEALTH_URL,
  activeHours = process.env.ACTIVE_HOURS,
  activeTimezone = process.env.ACTIVE_TIMEZONE,
  timeoutMs = toPositiveInt(
    process.env.KEEP_ALIVE_TIMEOUT_MS,
    DEFAULT_TIMEOUT_MS,
    1000,
  ),
  isProduction = process.env.NODE_ENV === "production",
  now = new Date(),
  fetchFn = fetch,
  logger = console,
} = {}) {
  try {
    if (!isWithinActiveHours(now, activeHours, activeTimezone, logger)) {
      logger.info("KEEP_ALIVE_OUTSIDE_ACTIVE_HOURS");
      return { skippedOutsideActiveHours: true, results: [] };
    }

    const targets = [
      { name: "backend", url: backendHealthUrl },
      { name: "ai", url: aiHealthUrl },
    ].filter((t) => typeof t.url === "string" && t.url.trim().length > 0);

    if (targets.length === 0) {
      logger.warn(
        "KEEP_ALIVE_NO_TARGETS: Set BACKEND_HEALTH_URL and AI_HEALTH_URL to enable self-pinging.",
      );
      return { skippedOutsideActiveHours: false, results: [] };
    }

    const settled = await Promise.allSettled(
      targets.map((target) =>
        pingHealthTarget({
          name: target.name,
          url: target.url,
          timeoutMs,
          isProduction,
          fetchFn,
          logger,
        }),
      ),
    );

    const results = settled.map((item) =>
      item.status === "fulfilled"
        ? item.value
        : { ok: false, error: item.reason?.message || "Ping rejected" },
    );

    return { skippedOutsideActiveHours: false, results };
  } catch (err) {
    logger.error(
      `KEEP_ALIVE_TICK_ERROR: ${err?.message || "Unexpected scheduler failure"}`,
    );
    return { skippedOutsideActiveHours: false, results: [], error: err?.message };
  }
}

export function startKeepAlive(options = {}) {
  const logger = options.logger || console;
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  const backendHealthUrl =
    options.backendHealthUrl ?? process.env.BACKEND_HEALTH_URL;
  const aiHealthUrl = options.aiHealthUrl ?? process.env.AI_HEALTH_URL;

  const hasTargets = Boolean(
    backendHealthUrl?.trim() || aiHealthUrl?.trim(),
  );
  const enabledEnv = String(process.env.KEEP_ALIVE_ENABLED ?? "").trim().toLowerCase();
  if (enabledEnv === "false" || enabledEnv === "0") {
    logger.info("KEEP_ALIVE_DISABLED via KEEP_ALIVE_ENABLED");
    return { stop: () => {} };
  }

  if (!hasTargets) {
    if (isProduction) {
      logger.warn(
        "KEEP_ALIVE_NOT_STARTED: BACKEND_HEALTH_URL and AI_HEALTH_URL are not set (localhost fallback is disabled in production).",
      );
    }
    return { stop: () => {} };
  }

  const intervalMs = toPositiveInt(
    options.intervalMs ?? process.env.KEEP_ALIVE_INTERVAL_MS,
    DEFAULT_INTERVAL_MS,
    MIN_INTERVAL_MS,
  );

  const invokeTick = () => {
    void runKeepAliveTick({
      ...options,
      backendHealthUrl,
      aiHealthUrl,
      isProduction,
      logger,
    });
  };

  logger.info(
    `KEEP_ALIVE_STARTED intervalMs=${intervalMs} activeHours="${process.env.ACTIVE_HOURS || "*"}" timezone="${resolveTimezone(process.env.ACTIVE_TIMEZONE, logger)}"`,
  );

  const timer = setInterval(invokeTick, intervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  return {
    stop() {
      clearInterval(timer);
    },
    runOnce: invokeTick,
  };
}
