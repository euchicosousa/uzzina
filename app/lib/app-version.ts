/**
 * Each release renames the app files, so a tab opened before a release cannot
 * load the parts it had not used yet. These helpers detect that situation and
 * reload the page only when no work can be lost.
 */
const RELOADED_FOR_KEY = "uzzina:reloaded-for-version";
const ENTRY_PATTERN = /<script[^>]*\ssrc="([^"]*\/assets\/index-[^"]+\.js)"/;
// Forms on these pages also change through selectors, which leave no typing trace.
const FORM_PAGES = /^\/app\/(admin|profile|planejamento)(\/|$)/;

let typedOnPath: string | null = null;

export function readEntry(html: string): string | null {
  return ENTRY_PATTERN.exec(html)?.[1] ?? null;
}

function currentEntry(): string | null {
  return (
    document
      .querySelector('script[type="module"][src*="/assets/index-"]')
      ?.getAttribute("src") ?? null
  );
}

async function findNewerEntry(): Promise<string | null> {
  const current = currentEntry();
  if (!current) return null; // Development server: files are never renamed.
  try {
    const response = await fetch("/", { cache: "no-store" });
    if (!response.ok) return null;
    const published = readEntry(await response.text());
    return published && published !== current ? published : null;
  } catch {
    return null; // Offline: reloading would only replace the app with a browser error.
  }
}

export function canReloadSafely({ pageLoaded = true } = {}): boolean {
  const { pathname } = window.location;
  if (typedOnPath === pathname) return false;
  if (pageLoaded && FORM_PAGES.test(pathname)) return false;
  // The panel wrapper appears before its form; only a mounted form holds edits.
  return !document.querySelector(
    '[data-action-entry] textarea, [role="dialog"], [role="alertdialog"]',
  );
}

/** Reloads when a newer release exists and nothing can be lost. Returns whether it did. */
export async function reloadIfOutdated(options?: {
  pageLoaded?: boolean;
}): Promise<boolean> {
  if (!canReloadSafely(options)) return false;
  const newer = await findNewerEntry();
  // The person may have started typing while the check was running.
  if (!newer || !canReloadSafely(options)) return false;
  try {
    if (sessionStorage.getItem(RELOADED_FOR_KEY) === newer) return false;
    sessionStorage.setItem(RELOADED_FOR_KEY, newer);
  } catch {
    return false; // Without storage a repeated failure could reload forever.
  }
  window.location.reload();
  return true;
}

/** Updates an idle tab as soon as the person comes back to it. */
export function watchAppVersion(): void {
  document.addEventListener(
    "input",
    (event) => {
      // Search text is disposable, and open actions are checked on their own.
      if (
        event.target instanceof Element &&
        event.target.closest("[cmdk-root], [data-action-entry]")
      )
        return;
      typedOnPath = window.location.pathname;
    },
    true,
  );
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void reloadIfOutdated();
  });
}
