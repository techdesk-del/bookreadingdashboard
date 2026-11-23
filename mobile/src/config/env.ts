const DEFAULT_API_URL = 'https://bookreading-peach.vercel.app';

let runtimeApiUrl = (
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL
).replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  return runtimeApiUrl;
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    runtimeApiUrl = cleaned;
  }
}
