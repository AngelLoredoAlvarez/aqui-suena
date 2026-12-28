/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "packages-must-not-depend-on-apps",
      severity: "error",
      comment:
        "Clean Architecture: shared packages are inner layers, apps are outer. Never import upwards; invert with ports.",
      from: { path: "^packages/" },
      to: { path: "^(apps/|@aqui-suena/(web|mobile)(/|$))" },
    },
    {
      name: "config-must-stay-lowest-layer",
      severity: "error",
      comment: "config is the lowest layer: it must not import ui or navigation.",
      from: { path: "packages/config/src" },
      to: { path: "packages/(ui|navigation)/src" },
    },
    {
      name: "client-never-imports-server-entry",
      severity: "error",
      comment:
        "Client code (apps, shared UI) may only use the client-safe api entries (@aqui-suena/api/client and its client/* subpaths plus the pure time-format helper). Importing the api root evaluates initTRPC.create() in browsers and React Native, which throws, and the server entry pulls node:http into a client bundle.",
      from: { path: "(apps/[^/]+/(app|src)|packages/ui/src)" },
      to: {
        path: "packages/api/src",
        pathNot: "packages/api/src/(client(\\.ts|/.*\\.ts)|time-format\\.ts|domain/listener\\.ts)$",
      },
    },
    {
      name: "api-domain-must-not-depend-on-outer-layers",
      severity: "error",
      comment:
        "Clean Architecture: packages/api/src/domain is the inner layer. It must not import infrastructure or server; depend on ports instead. Tests are exempt because they may wire real adapters.",
      from: {
        path: "^packages/api/src/domain",
        pathNot: "\\.test\\.ts$",
      },
      to: { path: "^packages/api/src/(infrastructure|server)" },
    },
    {
      name: "production-must-not-import-test-support",
      severity: "error",
      comment:
        "Test doubles live in packages/api/src/testing and must never be reachable from production code. Tests are exempt because using them is their only purpose. The rule matches both the resolved path and the unresolved `@aqui-suena/api/testing` alias, because dependency-cruiser does not resolve tsconfig path aliases here.",
      from: {
        path: "^packages/api/src",
        pathNot: "(\\.test\\.ts$|^packages/api/src/testing/)",
      },
      to: { path: "^(packages/api/src/testing/|@aqui-suena/api/testing)" },
    },
    {
      name: "no-circular",
      severity: "error",
      comment: "A cycle means two modules cannot be reasoned about independently.",
      from: {},
      to: { circular: true },
    },
    {
      name: "api-domain-directory-must-not-depend-on-billing",
      severity: "error",
      comment:
        "Directory owns businesses and their visibility; billing may depend on it (downgrade hides businesses), never the reverse.",
      from: { path: "^packages/api/src/domain/directory", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/api/src/domain/billing" },
    },
    {
      name: "api-domain-accounts-must-not-depend-on-billing",
      severity: "error",
      comment:
        "Fiscal data belongs to the account; billing depends on accounts (invoice issuing reads the fiscal profile), never the reverse.",
      from: { path: "^packages/api/src/domain/accounts", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/api/src/domain/billing" },
    },
    {
      name: "api-domain-plans-must-stay-lowest",
      severity: "error",
      comment:
        "Plans and entitlements are a shared kernel: they must not import other domain modules.",
      from: { path: "^packages/api/src/domain/plans", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/api/src/domain/(?!plans)" },
    },
    {
      name: "api-infrastructure-must-not-depend-on-server",
      severity: "error",
      comment: "Infrastructure may depend on domain, never on the server layer.",
      from: { path: "^packages/api/src/infrastructure" },
      to: { path: "^packages/api/src/server" },
    },
    {
      name: "billing-infrastructure-must-not-depend-on-media-infrastructure",
      severity: "error",
      comment:
        "Sibling-context infrastructure imports hide ownership: a shared adapter belongs in a neutral context (infrastructure/r2), never inside another bounded context.",
      from: { path: "^packages/api/src/infrastructure/billing" },
      to: { path: "^packages/api/src/infrastructure/media" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: "node_modules|\\.next|\\.turbo|\\.expo|/dist/|/build/|/out/",
    // dependency-cruiser can't parse typescript >= 7, so swc keeps the layer rules working.
    parser: "swc",
    // Without this, `@aqui-suena/*` imports stay unresolved and every layer rule
    // silently skips them; the alias is how the whole codebase imports.
    tsConfig: { fileName: "tsconfig.base.json" },
  },
};
