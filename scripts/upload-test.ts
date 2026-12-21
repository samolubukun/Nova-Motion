import assert from "node:assert/strict";
import { uploadReference } from "../src/lib/uploads";

async function run() {
  const prevKey = process.env.WAVESPEED_API_KEY;
  const prevFetch = globalThis.fetch;

  process.env.WAVESPEED_API_KEY = "ws-test-key";

  const calls: Array<{
    url: string;
    method: string;
    headers: Record<string, string>;
  }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const method = init?.method ?? "GET";
    const headers: Record<string, string> = {};
    if (init?.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)) {
      for (const [k, v] of Object.entries(init.headers)) {
        headers[k.toLowerCase()] = String(v);
      }
    }
    calls.push({ url, method, headers });

    if (url.includes("/api/v3/media/uploads")) {
      return new Response(
        JSON.stringify({
          data: {
            download_url: "https://cdn.wavespeed.ai/uploads/test.png",
            upload: {
              url: "https://s3.mock.example/presigned-put",
              headers: {
                "Content-Type": "image/png",
                Authorization: "should-be-stripped",
              },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url === "https://s3.mock.example/presigned-put") {
      return new Response(null, { status: 200 });
    }

    throw new Error(`Unexpected fetch URL: ${url}`);
  }) as typeof fetch;

  try {
    const result = await uploadReference({
      name: "ref.png",
      type: "image/png",
      size: 4,
      bytes: Buffer.from([1, 2, 3, 4]),
    });

    assert.equal(result.driver, "wavespeed");
    assert.equal(result.url, "https://cdn.wavespeed.ai/uploads/test.png");
    assert.equal(calls.length, 2);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].headers.authorization, "Bearer ws-test-key");
    assert.equal(calls[1].method, "PUT");
    assert.equal(
      calls[1].headers.authorization,
      undefined,
      "PUT to presigned URL must NOT include Authorization header"
    );
    console.log("ok");
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.WAVESPEED_API_KEY;
    else process.env.WAVESPEED_API_KEY = prevKey;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
