// Serves the production build with the standalone server, the same way the Docker image does (D-36).
import { spawn } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standaloneDirectory = path.join(root, ".next", "standalone");
const serverFile = path.join(standaloneDirectory, "server.js");

if (!existsSync(serverFile)) {
  console.error("No production build found. Run `pnpm build` first.");
  process.exit(1);
}

cpSync(path.join(root, ".next", "static"), path.join(standaloneDirectory, ".next", "static"), {
  recursive: true,
  force: true,
});
if (existsSync(path.join(root, "public"))) {
  cpSync(path.join(root, "public"), path.join(standaloneDirectory, "public"), { recursive: true, force: true });
}

const server = spawn(process.execPath, [serverFile], {
  cwd: standaloneDirectory,
  env: { ...process.env, PORT: process.env.PORT ?? "3000", HOSTNAME: "127.0.0.1" },
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
