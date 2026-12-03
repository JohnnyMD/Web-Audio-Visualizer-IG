/** Formats a duration in seconds as `m:ss`. */
export function formatTime(seconds) {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
