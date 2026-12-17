/** Download a remote asset with a timeout and an HTTP status check. */
export async function fetchArrayBuffer(url: string, timeoutMs = 120000): Promise<ArrayBuffer> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    throw new Error(`Failed to download ${url.slice(0, 120)}: ${res.status} ${res.statusText}`);
  }
  return res.arrayBuffer();
}
