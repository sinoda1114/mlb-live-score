const BASE_URL = 'https://statsapi.mlb.com';
const TIMEOUT_MS = 20_000;

export async function fetchMLBData<T>(endpoint: string): Promise<T> {
  let response: Response;
  let body: string;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await response.text();
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error('MLB Stats API の応答がありませんでした。');
    }
    throw new Error('ネットワークエラーが発生しました。インターネット接続をご確認ください。');
  }

  if (!response.ok) {
    throw new Error(`MLB Stats API がエラーを返しました（${response.status}）。`);
  }
  return JSON.parse(body) as T;
}
