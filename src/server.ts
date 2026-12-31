import { createServer } from "node:http";
import type { ServerResponse } from "node:http";
import { publicCard } from "./catalog.ts";
import { locales, productAt, stages } from "./fixture.ts";
import { demoPage } from "./page.ts";

function send(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

function cardRequest(query: URLSearchParams, response: ServerResponse) {
  for (const key of query.keys()) {
    if (!["locale", "stage", "published"].includes(key) || query.getAll(key).length > 1) {
      return send(response, 400, { error: "Unknown or repeated parameter" });
    }
  }
  const locale = locales.find((value) => value === (query.get("locale") ?? "pl"));
  const stage = stages.find((value) => value === (query.get("stage") ?? "edited"));
  const flag = query.get("published") ?? "true";
  if (!locale || !stage || !["true", "false"].includes(flag)) {
    return send(response, 400, { error: "Invalid locale, stage or publication flag" });
  }

  return send(response, 200, publicCard(productAt(stage), locale, flag === "true"));
}

export function createDemoServer() {
  const page = demoPage();
  return createServer((request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "no-store");
    if (request.method !== "GET") {
      response.setHeader("Allow", "GET");
      return send(response, 405, { error: "Use GET" });
    }
    let url: URL;
    try {
      url = new URL(request.url ?? "/", "http://127.0.0.1");
    } catch {
      return send(response, 400, { error: "Invalid URL" });
    }
    if (url.pathname === "/api/card") return cardRequest(url.searchParams, response);
    if (url.pathname !== "/") return send(response, 404, { error: "Unknown route" });
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(page);
  });
}
