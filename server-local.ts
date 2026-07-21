import { createApp } from "./server";

async function startServer() {
  const app = await createApp();
  const port = Number.parseInt(process.env.PORT ?? "3000", 10);
  const host = process.env.HOST ?? "127.0.0.1";
  app.listen(port, host, () => console.log(`Server running on http://${host}:${port}`));
}

void startServer();
