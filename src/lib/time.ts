/** "방금 · 5분 전 · 3시간 전 · 2일 전 · 2026. 11. 3." */
export function timeAgo(value: string | Date, lang: string): string {
  const date = new Date(value);
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  const ko = lang !== 'en';
  if (seconds < 60) return ko ? '방금' : 'just now';
  if (seconds < 3600) return ko ? `${Math.floor(seconds / 60)}분 전` : `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return ko ? `${Math.floor(seconds / 3600)}시간 전` : `${Math.floor(seconds / 3600)}h`;
  if (seconds < 7 * 86400) return ko ? `${Math.floor(seconds / 86400)}일 전` : `${Math.floor(seconds / 86400)}d`;
  return date.toLocaleDateString(ko ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
