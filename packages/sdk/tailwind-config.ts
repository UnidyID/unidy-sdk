import { readFileSync } from "node:fs";
import { extname } from "node:path";
import postcss from "postcss";

const THEME_AND_UTILITIES = `
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme) prefix(u);
@import "tailwindcss/utilities.css" layer(utilities) prefix(u);
`;

const preflight = postcss.parse(readFileSync(require.resolve("tailwindcss/preflight.css"), "utf8"));

type Scope = { self: string; pseudoElement: (pseudo: string) => string; descendantOf: (selector: string) => string; keepHost: boolean };

const lightDomScope = (tag: string): Scope => ({
  self: `:where(${tag}, ${tag} *)`,
  pseudoElement: (pseudo) => `:where(${tag}, ${tag} *)${pseudo}`,
  descendantOf: (selector) => `:where(${tag}) ${selector}`,
  keepHost: false,
});

const shadowDomScope: Scope = {
  self: ":host, :host *",
  pseudoElement: (pseudo) => `:host${pseudo}, :host *${pseudo}`,
  descendantOf: (selector) => `:host ${selector}`,
  keepHost: true,
};

function scopeSelector(selector: string, scope: Scope): string | null {
  const trimmed = selector.trim();
  if (trimmed === "html") return null;
  if (trimmed === ":host") return scope.keepHost ? trimmed : null;
  if (trimmed === "*") return scope.self;
  if (trimmed.startsWith("::")) return scope.pseudoElement(trimmed);
  return scope.descendantOf(trimmed);
}

const scopedPreflightCache = new Map<string, string>();

/**
 * Tailwind's preflight, restricted to the descendants of one SDK element so it cannot restyle the host page. Styles of a shadow
 * component are scoped to its `:host`, which matches nothing in the document when the plugin merges them into another component.
 */
function scopedPreflight(scope: Scope, cacheKey: string): string {
  const cached = scopedPreflightCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const root = preflight.clone();
  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/.test((rule.parent as postcss.AtRule).name)) return;
    const selectors = rule.selectors.map((selector) => scopeSelector(selector, scope)).filter((selector): selector is string => !!selector);
    if (selectors.length === 0) {
      rule.remove();
      return;
    }
    rule.selectors = selectors;
  });
  root.walkAtRules((atRule) => {
    if (atRule.nodes && atRule.nodes.length === 0) atRule.remove();
  });

  const css = `@layer base { ${root.toString()} }`;
  scopedPreflightCache.set(cacheKey, css);
  return css;
}

function componentDeclaration(stylesheet: string): { tag?: string; shadow: boolean } {
  try {
    const source = readFileSync(stylesheet.replace(/\.css$/, ".tsx"), "utf8");
    return { tag: source.match(/tag:\s*"([a-z][a-z0-9-]*)"/)?.[1], shadow: /shadow:\s*true/.test(source) };
  } catch {
    return { shadow: false };
  }
}

/**
 * Per-file Tailwind configuration for `stencil-tailwind-plugin`. The plugin hands over component sources (utilities only) and
 * stylesheets, with or without a `?tag=` query. Only a stylesheet gets a preflight, so none leaks into other components: light-DOM
 * components append their CSS to the host document's `<head>` and get the preflight scoped to their own tag, shadow-DOM components
 * get it scoped to `:host`.
 */
export function injectTailwindConfiguration(filename: string): string {
  const [filePath, query = ""] = filename.split("?");
  if (extname(filePath) !== ".css") return THEME_AND_UTILITIES;

  const params = new URLSearchParams(query);
  const declared = params.has("tag") ? undefined : componentDeclaration(filePath);
  const tag = params.get("tag") ?? declared?.tag;
  if (!tag) return THEME_AND_UTILITIES;

  const shadow = params.get("encapsulation") === "shadow" || !!declared?.shadow;
  return `${THEME_AND_UTILITIES}\n${scopedPreflight(shadow ? shadowDomScope : lightDomScope(tag), shadow ? "shadow" : tag)}`;
}
