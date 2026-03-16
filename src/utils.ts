/** Return a JSON Response with the given body and status. */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      ...headers,
    },
  });
}

/** Return a plain-text error Response. */
export function errorResponse(message: string, status = 400): Response {
  return json({ error: message }, status);
}

/** Parse a URL and return the pathname segments (ignoring empty strings). */
export function getSegments(url: string): string[] {
  const { pathname } = new URL(url);
  return pathname.split("/").filter(Boolean);
}
