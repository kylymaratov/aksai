import { RawTrack } from "@aksai/common";

const CONFIG = {
  threshold: 5,
  minDuration: 30,
  maxDuration: 480,
  maxMixDuration: 5400,
  weights: {
    categoryMusic: 7,
    channelMusicKeyword: 5,
    artistTrackPattern: 5,
    strictMusicTitle: 6,
    featuring: 2,
    remixEtc: 3,
    mixOrPlaylist: 4,
    musicTagOrGenre: 3,
  },
  penalties: {
    categoryNonMusic: 3,
    mildTrashInTitle: 4,
    hardTrashInTitle: 12,
    trashInDescriptionOrTags: 4,
    veryLongTitle: 2,
  },
} as const;

const toLowerStrings = (arr: string[] | null | undefined): string[] =>
  Array.isArray(arr) ? arr.map((x) => String(x).toLowerCase().trim()) : [];

export const detectTrack = (video: RawTrack | null | undefined): boolean => {
  if (!video) return false;

  const title = (video.title || "").toLowerCase().trim();
  const channel = (video.channel || video.uploader || "").toLowerCase().trim();
  const description = (video.description || "").toLowerCase();
  const duration = video.duration || 0;

  const tags = toLowerStrings(video.tags);
  const categories = toLowerStrings(video.categories);

  const isMix = /\b(mix|playlist|set|compilation|lofi\s*beats)\b/i.test(title);

  if (duration > 0) {
    if (duration < CONFIG.minDuration) return false;
    if (isMix && duration > CONFIG.maxMixDuration) return false;
    if (!isMix && duration > CONFIG.maxDuration) return false;
  }

  if (video.artist || video.album) return true;

  if (
    channel.endsWith("- topic") ||
    channel.includes("official artist") ||
    channel.includes("vevo")
  ) {
    if (duration <= CONFIG.maxDuration) return true;
  }

  const hardTrashRegex =
    /\b(tutorial|how\s+to|review|unboxing|podcast|interview|news|gameplay|walkthrough|обзор|интервью|выпуск|новости|прохождение|геймплей|стрим|гайд|туториал|урок|разбор)\b/i;

  if (
    /\S+\s*[-–—]\s*\S+/.test(title) &&
    title.length < 65 &&
    !hardTrashRegex.test(title)
  ) {
    return true;
  }

  let score = 0;
  const w = CONFIG.weights;
  const p = CONFIG.penalties;

  const isMusicCategory = categories.includes("music");
  const isNonMusicCategory = categories.some((c) =>
    /gaming|education|news|sports|comedy|science|travel|autos|pets|nonprofit/i.test(
      c,
    ),
  );

  if (isMusicCategory) score += w.categoryMusic;
  if (isNonMusicCategory) score -= p.categoryNonMusic;

  if (/records|music|label|songs|soundtrack|beats/i.test(channel)) {
    score += w.channelMusicKeyword;
  }

  if (/\S+\s*[-–—]\s*\S+/.test(title)) {
    score += w.artistTrackPattern;
    const leftPart = title.split(/[-–—]/)[0];
    if (/\s+x\s+|\b(feat\.|ft\.)/i.test(leftPart)) {
      score += 1;
    }
  }

  if (/(feat\.|ft\.|prod\.|pres\.)/i.test(title)) score += w.featuring;

  if (
    /\b(remix|edit|bootleg|mashup|cover|slowed|reverb|sped\s*up)\b/i.test(title)
  )
    score += w.remixEtc;

  if (isMix) score += w.mixOrPlaylist;

  const isStrictMusicTitle =
    /official\s+(music\s+video|audio|lyric|track|visualizer|video)|lyric\s+video|\b(ost|theme|opening|ending|soundtrack)\b/i.test(
      title,
    );

  if (isStrictMusicTitle) score += w.strictMusicTitle;

  const hasMusicImmunity = isMusicCategory || isStrictMusicTitle;

  if (tags.length > 0) {
    const musicTagsRegex =
      /music|audio|song|track|lyrics|remix|beats|instrumental|soundtrack|ost|hip\s*hop|rap|pop|rock|electronic|techno|house|phonk|lofi|edm/i;
    if (tags.some((tag) => musicTagsRegex.test(tag))) {
      score += w.musicTagOrGenre;
    }
  }

  const mildTrashRegex =
    /\b(reaction|vlog|trailer|teaser|movie\s+clip|реакция|приколы)\b/i;

  if (hardTrashRegex.test(title)) {
    score -= p.hardTrashInTitle;
  } else if (mildTrashRegex.test(title)) {
    score -= hasMusicImmunity ? 0 : p.mildTrashInTitle;
  }

  if (!hasMusicImmunity && description.length > 0) {
    if (hardTrashRegex.test(description) || mildTrashRegex.test(description)) {
      score -= p.trashInDescriptionOrTags;
    }
  }

  if (tags.length > 0) {
    const trashTagsRegex =
      /gaming|lets\s*play|vlogger|blogger|\bdiy\b|education|tech|gadgets/i;
    if (
      tags.some((tag) => hardTrashRegex.test(tag) || trashTagsRegex.test(tag))
    ) {
      score -= hasMusicImmunity
        ? p.trashInDescriptionOrTags / 2
        : p.trashInDescriptionOrTags;
    }
  }

  if (title.length > 110 || title.split(/\s+/).length > 16) {
    score -= p.veryLongTitle;
  }

  return score >= CONFIG.threshold;
};
