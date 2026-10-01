export function normalizeTrackTitle(rawTitle: string) {
  if (!rawTitle) return "";
  return rawTitle
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .replace(
      /\b(official|video|music|audio|lyric|hd|4k|vevo|full|version|high|quality|hq|original|extended|mix|remastered|karaoke|amv|prod|by|out\s+now|premiere)\b/gi,
      "",
    )
    .replace(/(?:no\.?|#|№)\s*\d+/gi, "")
    .replace(/\b(?:ft\.?|feat\.?|featuring)\b\s+[^-\n]+/gi, "")
    .replace(/[^\w\s\u0400-\u04FF-]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}
