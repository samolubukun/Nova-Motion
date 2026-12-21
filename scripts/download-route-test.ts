/** Checks GET /api/generations/:id/file against a stub render server. */
import * as http from "node:http";
import type { AddressInfo } from "node:net";

async function main() {
  const server = http.createServer((req, res) => {
    if (req.url === "/generations/g1") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ job: { prompt: "Neon city, at night!! with rain", outputs: [{ url: "/files/a.mp4", contentType: "video/mp4" }, { url: "/files/b.png", contentType: "image/png" }] } }));
    } else if (req.url === "/generations/g2") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ job: { prompt: "", outputs: [] } }));
    } else if (req.url?.startsWith("/files/")) {
      res.setHeader("content-type", "application/octet-stream");
      res.end(Buffer.from([1, 2, 3, 4]));
    } else { res.statusCode = 404; res.end("{}"); }
  });
  await new Promise<void>((r) => server.listen(0, r));
  process.env.RENDER_SERVER_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const { GET } = await import("../src/app/api/generations/[id]/file/route");
  const { NextRequest } = await import("next/server");
  const call = (id: string, qs: string) =>
    GET(new NextRequest(`http://x/api/generations/${id}/file${qs}`), { params: Promise.resolve({ id }) });
  const assert = (c: unknown, m: string) => { if (!c) { console.error("FAIL", m); process.exit(1); } };

  let r = await call("g1", "?download");
  assert(r.status === 200 && (await r.arrayBuffer()).byteLength === 4, "streams the output");
  assert(r.headers.get("content-disposition") === 'attachment; filename="neon-city-at-night-with-rain.mp4"', `named from prompt: ${r.headers.get("content-disposition")}`);
  assert(r.headers.get("content-type") === "video/mp4", "keeps content type");
  r = await call("g1", "?i=1&download");
  assert(r.headers.get("content-disposition")?.endsWith('.png"'), "?i picks the second output");
  r = await call("g1", "");
  assert(!r.headers.get("content-disposition"), "no attachment without ?download");
  r = await call("g2", "?download");
  assert(r.status === 404, "no output yet -> 404");
  r = await call("missing", "");
  assert(r.status === 404, "unknown id -> 404");
  server.close();
  console.log("ok (download route)");
}
main().catch((e) => { console.error(e); process.exit(1); });
