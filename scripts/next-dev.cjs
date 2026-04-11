/* eslint-disable @typescript-eslint/no-require-imports */

const { spawn } = require("node:child_process");
const path = require("node:path");

const nativeBindingPackages = {
  "darwin-arm64": {
    packageName: "@next/swc-darwin-arm64",
    binaryName: "next-swc.darwin-arm64.node",
  },
  "darwin-x64": {
    packageName: "@next/swc-darwin-x64",
    binaryName: "next-swc.darwin-x64.node",
  },
  "linux-arm64": {
    packageName: "@next/swc-linux-arm64-gnu",
    binaryName: "next-swc.linux-arm64-gnu.node",
  },
  "linux-x64": {
    packageName: "@next/swc-linux-x64-gnu",
    binaryName: "next-swc.linux-x64-gnu.node",
  },
  "win32-arm64": {
    packageName: "@next/swc-win32-arm64-msvc",
    binaryName: "next-swc.win32-arm64-msvc.node",
  },
  "win32-x64": {
    packageName: "@next/swc-win32-x64-msvc",
    binaryName: "next-swc.win32-x64-msvc.node",
  },
};

function canUseTurbopack() {
  if (process.env.FORCE_WEBPACK === "1") {
    return false;
  }

  if (process.env.FORCE_TURBOPACK === "1") {
    return true;
  }

  const bindingInfo = nativeBindingPackages[`${process.platform}-${process.arch}`];

  if (!bindingInfo) {
    return false;
  }

  try {
    const packageJsonPath = require.resolve(`${bindingInfo.packageName}/package.json`);
    const binaryPath = path.join(path.dirname(packageJsonPath), bindingInfo.binaryName);

    require(binaryPath);
    return true;
  } catch {
    return false;
  }
}

const args = canUseTurbopack() ? ["next", "dev", "--turbopack"] : ["next", "dev", "--webpack"];
const modeLabel = args.includes("--turbopack") ? "Turbopack" : "Webpack";
const nextBinPath = require.resolve("next/dist/bin/next");

console.log(`[mini-trello] Starting Next dev with ${modeLabel}.`);

const child = spawn(process.execPath, [nextBinPath, ...args.slice(1)], {
  stdio: "inherit",
  shell: false,
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});
