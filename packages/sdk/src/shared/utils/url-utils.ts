/**
 * Removes a query parameter from the current URL and updates the browser history.
 * Uses `replaceState` to avoid adding a new history entry.
 *
 * @param param - The name of the query parameter to remove
 * @returns The value of the removed parameter (the last one if it occurs several times), or null if it wasn't present
 *
 * @example
 * ```ts
 * // URL: https://example.com?token=abc123&foo=bar
 * const token = clearUrlParam("token");
 * // token = "abc123"
 * // URL is now: https://example.com?foo=bar
 * ```
 */
export function clearUrlParam(param: string): string | null {
  const url = new URL(window.location.href);
  const value = url.searchParams.getAll(param).pop() ?? null;

  if (url.searchParams.has(param)) {
    url.searchParams.delete(param);
    window.history.replaceState(null, "", url.toString());
  }

  return value;
}

const AUTH_REDIRECT_PARAMS = ["sdk_login_sid", "sid", "auth_payload", "error", "fields"];

/**
 * Removes the parameters the SDK appends to a return URL after a login (`sdk_login_sid`, `sid`, `auth_payload`, `error`, `fields`),
 * so a stale result from an earlier attempt is never sent along as the redirect target of the next one.
 */
export function stripAuthRedirectParams(href: string): string {
  const url = new URL(href, window.location.href);
  for (const param of AUTH_REDIRECT_PARAMS) {
    url.searchParams.delete(param);
  }
  return url.toString();
}
