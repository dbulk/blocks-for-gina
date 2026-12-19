/** Formats seconds as mm:ss, or h:mm:ss from one hour up. */
const formatDuration = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safeSeconds / 3600);
  const m = Math.floor((safeSeconds % 3600) / 60).toString().padStart(2, '0');
  const s = (safeSeconds % 60).toString().padStart(2, '0');
  return `${h > 0 ? `${h}:` : ''}${m}:${s}`;
};

export default formatDuration;
