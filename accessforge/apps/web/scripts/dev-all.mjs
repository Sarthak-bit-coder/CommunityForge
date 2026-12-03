// One command for the whole site: `npm run dev:all`, then open http://localhost:3000.
// Starts the Community service (Flask) and, when PostgreSQL answers, the Routes API (FastAPI)
// behind the web app. A service already answering on its port is left alone; the Routes API
// checks its own OpenAPI document, because another app can hold port 8000.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const web = path.join(root, "accessforge/apps/web");
const api = path.join(root, "accessforge/services/api");
const community = path.join(root, "community");
const win = process.platform === "win32";

const children = [];
const run = (name, cmd, args, cwd) => {
  const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: win && cmd === "npx" });
  child.on("exit", (code) => console.log(`[dev:all] ${name} stopped (${code})`));
  children.push(child);
};

const reachable = (port, host = "127.0.0.1") =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host });
    socket.setTimeout(800);
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
    socket.once("timeout", () => (socket.destroy(), resolve(false)));
  });

// Flask: the web app proxies /api/community/* and /auth/google/* to it.
const python = path.join(community, ".venv", win ? "Scripts/python.exe" : "bin/python");
if (await reachable(5000)) console.log("[dev:all] community already running on :5000");
else if (!existsSync(python))
  console.log("[dev:all] community/.venv missing, see CLAUDE.md first-time setup");
else run("community", python, ["app.py"], community);

// Routes API: only with a database, otherwise the Routes pages show their polite error.
const envFile = path.join(api, ".env");
const dbLine = existsSync(envFile)
  ? readFileSync(envFile, "utf8").match(/^DATABASE_URL=(.+)$/m)?.[1]
  : undefined;
// Port 8000 can be taken by an unrelated app, so ask for the API's own OpenAPI document.
const apiUp = await fetch("http://127.0.0.1:8000/openapi.json")
  .then((response) => response.ok)
  .catch(() => false);
if (apiUp) console.log("[dev:all] Routes API already running on :8000");
else if (await reachable(8000))
  console.log("[dev:all] Routes API skipped: port 8000 is used by another app, free it first");
else if (!dbLine) console.log("[dev:all] Routes API skipped: no DATABASE_URL in services/api/.env");
else {
  const db = new URL(dbLine.trim().replace(/^postgresql\+\w+:/, "postgresql:"));
  if (await reachable(Number(db.port || 5432), db.hostname)) {
    run(
      "routes-api",
      "python",
      [
        "-m",
        "uv",
        "run",
        "uvicorn",
        "accessforge_api.main:create_app",
        "--factory",
        "--port",
        "8000",
      ],
      api,
    );
  } else console.log("[dev:all] Routes API skipped: PostgreSQL is not answering");
}

run("web", "npx", ["next", "dev"], web);

const stop = () => children.forEach((c) => c.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
