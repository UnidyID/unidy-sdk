import type { Config } from "@stencil/core";
import { visualizer } from "rollup-plugin-visualizer";
import tailwind, { tailwindHMR } from "stencil-tailwind-plugin";
import { injectTailwindConfiguration } from "./tailwind-config";

export const config: Config = {
  namespace: "sdk",
  tsconfig: "tsconfig.json",
  srcDir: "src",

  globalScript: "src/globalScript.ts",
  outputTargets: [
    {
      type: "dist",
      esmLoaderPath: "../loader",
      copy: [
        { src: "sdk.css", dest: "sdk.css" },
        { src: "locales", dest: "locales" },
      ],
    },
    { type: "dist-custom-elements" },
    { type: "docs-readme" },
    {
      type: "www",
      serviceWorker: null,
      copy: [
        { src: "sdk.css", dest: "sdk.css" },
        { src: "demo-build.css", dest: "demo.css" },
        { src: "auth/index.html", dest: "auth/index.html" },
        { src: "auth/passkey.html", dest: "auth/passkey.html" },
        { src: "newsletter/index.html", dest: "newsletter/index.html" },
        { src: "ticketable/index.html", dest: "ticketable/index.html" },
        { src: "ticketable/transfers.html", dest: "ticketable/transfers.html" },
        { src: "transaction/index.html", dest: "transaction/index.html" },
        { src: "auth/single-step.html", dest: "auth/single-step.html" },
        { src: "oauth/index.html", dest: "oauth/index.html" },
        { src: "profile/index.html", dest: "profile/index.html" },
        { src: "profile/email-change.html", dest: "profile/email-change.html" },
        { src: "profile/partial.html", dest: "profile/partial.html" },
        { src: "registration/internal-matching.html", dest: "registration/internal-matching.html" },
        { src: "services/index.html", dest: "services/index.html" },
      ],
    },
  ],

  rollupPlugins: {
    after: [process.env.ANALYZE === "true" ? visualizer() : null],
  },

  plugins: [tailwind({ injectTailwindConfiguration }), tailwindHMR({ injectTailwindConfiguration })],
  testing: {
    browserHeadless: "shell",
    testPathIgnorePatterns: ["/node_modules/", "/e2e/", "/dist/", "/www/", "/loader/"],
    setupFiles: ["<rootDir>/src/test-setup.ts"],
  },
  devServer: { reloadStrategy: "pageReload", openBrowser: false },
};
