const { spawnSync } = require("node:child_process");
const mode = process.argv[2] === "start" ? "start" : "build";
const env = {...process.env, REACT_APP_VORZA_PREVIEW: "true", REACT_APP_LOCAL_DEMO: "false", GENERATE_SOURCEMAP: "false", PUBLIC_URL: "/"};
const { status } = spawnSync(process.execPath, [require.resolve("react-scripts/scripts/" + mode + ".js")], { env, stdio: "inherit" });
if (status !== 0) process.exit(status || 1);
if (mode === "build") {
  const fs = require("node:fs");
  for (const name of ["_headers", "_redirects"]) fs.copyFileSync("netlify-preview/" + name, "build/" + name);
}
