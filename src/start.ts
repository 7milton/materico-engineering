import { createDemoServer } from "./server.ts";

const port = Number(process.env.PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535.");
}

createDemoServer().listen(port, "127.0.0.1", () => {
  console.log(`MateRico engineering demo at http://127.0.0.1:${port}`);
});
