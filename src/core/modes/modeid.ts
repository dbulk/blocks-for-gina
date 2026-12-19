// Ids that older versions stored in saves and high scores.
const RENAMED_MODE_IDS: Readonly<Record<string, string>> = {
  arcade: 'classic',
  zen: 'infinite'
};

const canonicalModeId = (modeId: string): string => {
  const trimmed = modeId.trim();
  return RENAMED_MODE_IDS[trimmed] ?? trimmed;
};

export default canonicalModeId;
