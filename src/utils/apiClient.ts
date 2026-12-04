/**
 * Safely performs a JSON POST request without ever throwing
 * "Failed to execute 'json' on 'Response': Unexpected end of JSON input"
 * if a server or proxy returns an empty body or non-JSON error page.
 */
export async function postJson<T = any>(
  url: string,
  payload: unknown
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let parsed: any = null;

  if (rawText && rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      throw new Error(parsed.error);
    }
    if (response.status === 404 || response.status === 405) {
      throw new Error(
        `API route ${url} is unavailable (HTTP ${response.status}). Ensure the full-stack server is running and redeploy.`
      );
    }
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new Error(
        `The server timed out or is restarting (HTTP ${response.status}). Please try submitting again.`
      );
    }
    throw new Error(
      `Request failed with HTTP ${response.status}${
        rawText.trim() ? `: ${rawText.trim().slice(0, 140)}` : ' (empty response body)'
      }`
    );
  }

  if (parsed === null) {
    throw new Error(
      'The server returned an empty or invalid response. Please refresh the page and try again.'
    );
  }

  return parsed as T;
}
