const forbid = (name, from, to) => ({ name, severity: "error", from, to })
module.exports = {
  forbidden: [
    forbid("no-runtime-cycles", {}, { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } }),
    forbid("no-unresolved", {}, { couldNotResolve: true, pathNot: "^cloudflare:workers$" }),
    forbid("kernel-independent", { path: "^src/core/kernel\\.ts$" }, { path: "^src/" }),
    forbid("core-independent", { path: "^src/core/" }, { path: "^src/(?!core/)" }),
    forbid(
      "physical-rules-independent-of-claims",
      { path: "^src/domain/(plots|plot-hazards|cold-chain|weather|hydrology|hail)\\.ts$" },
      { path: "^src/domain/(office/|software/|cold-cover\\.ts$|finance\\.ts$)" },
    ),
    forbid(
      "weather-does-not-dispatch",
      { path: "^src/domain/weather\\.ts$" },
      { path: "^src/domain/(rights|environment|hydrology|hail|operations|step)\\.ts$" },
    ),
    forbid("domain-inward", { path: "^src/domain/" }, { path: "^src/(?!core/|domain/)" }),
    forbid("no-node-builtins", { path: "^src/(?!runtime/)" }, { dependencyTypes: ["core"] }),
    forbid(
      "runtime-allowlisted-builtins",
      { path: "^src/runtime/" },
      { dependencyTypes: ["core"], pathNot: "^(node:)?crypto$" },
    ),
    forbid(
      "no-platform-inside",
      { path: "^src/(?!runtime/)" },
      { path: "^(node:|cloudflare:|node_modules/(@cloudflare|@modelcontextprotocol|wrangler|zod)/)" },
    ),
    forbid("no-adapters-in-engine", { path: "^src/engine\\.ts$" }, { path: "^src/runtime/" }),
    forbid("no-test-or-tool-import", { path: "^src/" }, { path: "^(scripts|test)/" }),
    forbid("use-public-engine", { path: "^(src/runtime|scripts)/" }, { path: "^src/domain/" }),
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "node", "default"],
      extensions: [".ts", ".js", ".json"],
    },
  },
}
