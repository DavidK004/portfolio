// Mock Telegram and Umami server for E2E and Lighthouse. Node built-ins only; run with `node tests/mock-server/server.ts`.
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { MOCK_SERVER_PORT } from "./config.ts";

type Behavior = { mode: "ok" | "error" | "hang"; delayMs: number };
type RecordedRequest = { path: string; body: unknown };

const defaultBehavior: Behavior = { mode: "ok", delayMs: 0 };
let behavior: Behavior = { ...defaultBehavior };
let records: RecordedRequest[] = [];
let nextMessageId = 1;

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function sendJson(response: ServerResponse, status: number, payload: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(payload));
}

async function handleSendMessage(request: IncomingMessage, response: ServerResponse, pathname: string) {
  records.push({ path: pathname, body: parseJson(await readBody(request)) });
  const { mode, delayMs } = behavior;
  const timer = setTimeout(
    () => {
      if (mode === "ok") {
        sendJson(response, 200, { ok: true, result: { message_id: nextMessageId++ } });
      } else if (mode === "error") {
        sendJson(response, 500, { ok: false, error_code: 500, description: "mock failure" });
      }
    },
    mode === "hang" ? 2 ** 31 - 1 : delayMs,
  );
  // Covers hang (never answers) and a client abort during the delay.
  response.on("close", () => clearTimeout(timer));
  if (mode === "hang") timer.unref();
}

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? "/", "http://mock");
    const method = request.method ?? "GET";

    if (method === "GET" && pathname === "/__mock/health") {
      sendJson(response, 200, { ok: true });
    } else if (method === "POST" && pathname === "/__mock/reset") {
      records = [];
      behavior = { ...defaultBehavior };
      sendJson(response, 200, { ok: true });
    } else if (method === "POST" && pathname === "/__mock/telegram/behavior") {
      const body = parseJson(await readBody(request)) as { mode?: string; delayMs?: number } | null;
      if (body?.mode !== "ok" && body?.mode !== "error" && body?.mode !== "hang") {
        sendJson(response, 400, { ok: false });
        return;
      }
      behavior = { mode: body.mode, delayMs: typeof body.delayMs === "number" ? body.delayMs : 0 };
      sendJson(response, 200, { ok: true });
    } else if (method === "GET" && pathname === "/__mock/telegram/requests") {
      sendJson(response, 200, records);
    } else if (method === "POST" && /^\/bot[^/]+\/sendMessage$/.test(pathname)) {
      await handleSendMessage(request, response, pathname);
    } else if (method === "GET" && pathname === "/script.js") {
      response.writeHead(200, { "content-type": "application/javascript" });
      response.end();
    } else if (method === "POST" && pathname === "/api/send") {
      await readBody(request);
      sendJson(response, 200, {});
    } else {
      sendJson(response, 404, { ok: false });
    }
  } catch {
    if (!response.headersSent) sendJson(response, 500, { ok: false });
  }
});

server.listen(MOCK_SERVER_PORT, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => process.exit(0));
  });
}
