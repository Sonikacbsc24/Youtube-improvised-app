const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_API_KEY = "AIzaSyAoeZO8qIe_IYFx910qpFvbsRsLoapC78s";
const RESPONSE_CACHE_TTL_MS = 10 * 60 * 1000;
const RESPONSE_CACHE_MAX = 80;
const responseCache = new Map();
const inFlightRequests = new Map();
const FALLBACK_VIDEO_POOL = [
  { videoId: "Ke90Tje7VS0", title: "React Native Full Course for Beginners", channel: "Code Academy", thumbnail: "https://img.youtube.com/vi/Ke90Tje7VS0/hqdefault.jpg", duration: "58:42" },
  { videoId: "PkZNo7MFNFg", title: "JavaScript Tutorial for Beginners", channel: "freeCodeCamp.org", thumbnail: "https://img.youtube.com/vi/PkZNo7MFNFg/hqdefault.jpg", duration: "3:26:42" },
  { videoId: "rfscVS0vtbw", title: "Python Programming Beginner Guide", channel: "freeCodeCamp.org", thumbnail: "https://img.youtube.com/vi/rfscVS0vtbw/hqdefault.jpg", duration: "4:26:52" },
  { videoId: "MsnQ5uepIaE", title: "Data Structures and Algorithms Explained", channel: "CS Tutorials", thumbnail: "https://img.youtube.com/vi/MsnQ5uepIaE/hqdefault.jpg", duration: "48:10" },
  { videoId: "H14bBuluwB8", title: "How the Internet Works in 5 Minutes", channel: "Tech QuickLearn", thumbnail: "https://img.youtube.com/vi/H14bBuluwB8/hqdefault.jpg", duration: "5:18" },
  { videoId: "dQw4w9WgXcQ", title: "Music Mix - Trending Global Hits", channel: "Top Mixes", thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg", duration: "24:13" },
  { videoId: "ysz5S6PUM-U", title: "YouTube API Project Tutorial", channel: "Dev Projects", thumbnail: "https://img.youtube.com/vi/ysz5S6PUM-U/hqdefault.jpg", duration: "32:01" },
  { videoId: "3fumBcKC6RE", title: "AI and Machine Learning Basics", channel: "Science Simplified", thumbnail: "https://img.youtube.com/vi/3fumBcKC6RE/hqdefault.jpg", duration: "17:49" },
  { videoId: "fLexgOxsZu0", title: "UI Design Principles Every Developer Should Know", channel: "Design Talks", thumbnail: "https://img.youtube.com/vi/fLexgOxsZu0/hqdefault.jpg", duration: "12:11" },
  { videoId: "9No-FiEInLA", title: "Startup Story: Building a Product from Scratch", channel: "Build in Public", thumbnail: "https://img.youtube.com/vi/9No-FiEInLA/hqdefault.jpg", duration: "21:33" },
  { videoId: "D9ioyEvdggk", title: "Short Science Facts You Should Know", channel: "Daily Science", thumbnail: "https://img.youtube.com/vi/D9ioyEvdggk/hqdefault.jpg", duration: "6:54" },
  { videoId: "jNQXAC9IVRw", title: "Me at the zoo", channel: "jawed", thumbnail: "https://img.youtube.com/vi/jNQXAC9IVRw/hqdefault.jpg", duration: "0:19" },
];

function requireApiKey() {
  if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === "YOUR_YOUTUBE_API_KEY") {
    throw new Error("Missing YouTube API key. Set it in services/youtubeApi.js");
  }
}

function formatDuration(isoDuration = "") {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "0:00";

  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function durationToSeconds(isoDuration = "") {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

function formatViews(value = "0") {
  const num = Number(value);
  if (Number.isNaN(num)) return "0 views";
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B views`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M views`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K views`;
  return `${num} views`;
}

function formatSubs(value = "0") {
  const num = Number(value);
  if (Number.isNaN(num)) return "0 subscribers";
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B subscribers`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M subscribers`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K subscribers`;
  return `${num} subscribers`;
}

function timeAgo(dateString) {
  const now = new Date();
  const then = new Date(dateString);
  const seconds = Math.max(1, Math.floor((now - then) / 1000));
  const units = [
    { label: "year", value: 31536000 },
    { label: "month", value: 2592000 },
    { label: "week", value: 604800 },
    { label: "day", value: 86400 },
    { label: "hour", value: 3600 },
    { label: "minute", value: 60 },
  ];

  for (const unit of units) {
    const amount = Math.floor(seconds / unit.value);
    if (amount >= 1) {
      return `${amount} ${unit.label}${amount > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
}

function interleaveFeeds(primary = [], secondary = [], maxResults = 20) {
  const merged = [];
  const seen = new Set();
  let p = 0;
  let s = 0;

  while (merged.length < maxResults && (p < primary.length || s < secondary.length)) {
    for (let i = 0; i < 2 && p < primary.length && merged.length < maxResults; i += 1) {
      const item = primary[p];
      p += 1;
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }

    if (s < secondary.length && merged.length < maxResults) {
      const item = secondary[s];
      s += 1;
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
  }

  return merged.slice(0, maxResults);
}

function toFallbackVideo(item, index = 0, regionCode = "IN") {
  return {
    id: `fallback-${item.videoId}`,
    videoId: item.videoId,
    title: item.title,
    description: `${item.title} (offline fallback feed)`,
    thumbnail: item.thumbnail,
    channel: item.channel,
    channelAvatar: null,
    views: `${(index + 1) * 100 + 900}K views`,
    viewsCount: String((index + 1) * 100000),
    time: `${index + 1} days ago`,
    publishedAt: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
    duration: item.duration,
    durationIso: "",
    durationSeconds: 0,
    channelSubs: `${index + 2}00K subscribers`,
    channelSubscriberCount: String((index + 2) * 100000),
    regionCode,
  };
}

function getFallbackVideos({ query = "", maxResults = 20, regionCode = "IN" }) {
  const lower = (query || "").toLowerCase().trim();
  const ranked = FALLBACK_VIDEO_POOL
    .map((item, index) => {
      const hay = `${item.title} ${item.channel}`.toLowerCase();
      const score = lower ? (hay.includes(lower) ? 2 : lower.split(/\s+/).filter((w) => w && hay.includes(w)).length) : 1;
      return { item, index, score };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .filter((entry) => entry.score > 0)
    .slice(0, maxResults);

  return ranked.map((entry, idx) => toFallbackVideo(entry.item, idx, regionCode));
}

function getCacheKey(path, params) {
  const sorted = Object.entries(params || {})
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return `${path}?${new URLSearchParams(sorted).toString()}`;
}

function getCachedResponse(key) {
  const item = responseCache.get(key);
  if (!item) return null;
  if (Date.now() - item.timestamp > RESPONSE_CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return item.payload;
}

function setCachedResponse(key, payload) {
  responseCache.set(key, { payload, timestamp: Date.now() });
  if (responseCache.size > RESPONSE_CACHE_MAX) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
}

async function fetchJson(path, params) {
  const cleanedParams = Object.entries({ ...params, key: YOUTUBE_API_KEY }).reduce(
    (acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        acc[key] = value;
      }
      return acc;
    },
    {},
  );
  const cacheKey = getCacheKey(path, cleanedParams);
  const cached = getCachedResponse(cacheKey);
  if (cached) return cached;

  const running = inFlightRequests.get(cacheKey);
  if (running) return running;

  const task = (async () => {
    const query = new URLSearchParams(cleanedParams).toString();
    const response = await fetch(`${YOUTUBE_API_BASE}${path}?${query}`);
    const payload = await response.json();
    if (!response.ok || payload.error) {
      const quotaExceeded =
        payload?.error?.errors?.some((err) => err.reason === "quotaExceeded") ||
        /quota/i.test(payload?.error?.message || "");
      if (quotaExceeded) {
        throw new Error("YouTube API quota exceeded for today. Please try again later.");
      }
      throw new Error(payload?.error?.message || "YouTube API request failed");
    }
    setCachedResponse(cacheKey, payload);
    return payload;
  })();

  inFlightRequests.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export async function searchYouTubeVideos({
  query,
  regionCode = "IN",
  order = "relevance",
  publishedAfter,
  videoDuration = "any",
  maxResults = 20,
  includeChannelDetails = true,
}) {
  requireApiKey();
  const requestedDuration = videoDuration;
  const apiVideoDuration =
    requestedDuration === "long_20_45" || requestedDuration === "long_45_plus"
      ? "long"
      : requestedDuration;

  let searchPayload;
  try {
    searchPayload = await fetchJson("/search", {
      part: "snippet",
      type: "video",
      q: query,
      maxResults: String(maxResults),
      regionCode,
      order,
      publishedAfter,
      videoDuration: apiVideoDuration,
      safeSearch: "moderate",
    });
  } catch (error) {
    if (/quota exceeded/i.test(error?.message || "")) {
      return getFallbackVideos({ query, maxResults, regionCode });
    }
    throw error;
  }

  const videoIds = searchPayload.items.map((item) => item.id.videoId).filter(Boolean);
  if (!videoIds.length) return [];

  const videoPayload = await fetchJson("/videos", {
    part: "snippet,contentDetails,statistics",
    id: videoIds.join(","),
    maxResults: String(videoIds.length),
  });

  const channelIds = Array.from(
    new Set(videoPayload.items.map((item) => item.snippet.channelId).filter(Boolean)),
  );

  const channelPayload =
    includeChannelDetails && channelIds.length
      ? await fetchJson("/channels", {
          part: "snippet,statistics",
          id: channelIds.join(","),
          maxResults: String(channelIds.length),
        })
      : { items: [] };

  const channelMap = channelPayload.items.reduce((acc, channel) => {
    acc[channel.id] = channel;
    return acc;
  }, {});

  const mappedVideos = videoPayload.items.map((item) => {
    const channel = channelMap[item.snippet.channelId];
    const thumb =
      item.snippet.thumbnails?.high?.url ||
      item.snippet.thumbnails?.medium?.url ||
      item.snippet.thumbnails?.default?.url;
    const durationIso = item.contentDetails?.duration || "";
    const durationSeconds = durationToSeconds(durationIso);

    return {
      id: item.id,
      videoId: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: thumb,
      channel: item.snippet.channelTitle,
      channelAvatar: channel?.snippet?.thumbnails?.default?.url || null,
      views: formatViews(item.statistics?.viewCount || "0"),
      viewsCount: item.statistics?.viewCount || "0",
      time: timeAgo(item.snippet.publishedAt),
      publishedAt: item.snippet.publishedAt,
      duration: formatDuration(durationIso),
      durationIso,
      durationSeconds,
      channelSubs: formatSubs(channel?.statistics?.subscriberCount || "0"),
      channelSubscriberCount: channel?.statistics?.subscriberCount || "0",
      regionCode,
    };
  });

  if (requestedDuration === "long_20_45") {
    return mappedVideos.filter(
      (item) => item.durationSeconds >= 20 * 60 && item.durationSeconds <= 45 * 60,
    );
  }

  if (requestedDuration === "long_45_plus") {
    return mappedVideos.filter((item) => item.durationSeconds > 45 * 60);
  }

  return mappedVideos;
}

export async function getHomeVideos({
  category = "All",
  regionCode = "IN",
  maxResults = 20,
}) {
  requireApiKey();

  const normalizedCategory = (category || "All").toLowerCase();
  const useMostPopular = normalizedCategory === "all";

  if (useMostPopular) {
    // Keep Home API cost low: one primary feed + one lightweight blend.
    const [primaryFeed, blendedFeed] = await Promise.all([
      searchYouTubeVideos({
        query: "trending india today",
        regionCode,
        order: "viewCount",
        maxResults: Math.max(12, maxResults),
        includeChannelDetails: true,
      }),
      searchYouTubeVideos({
        query: "technology coding science creators",
        regionCode,
        order: "relevance",
        maxResults: Math.max(8, Math.floor(maxResults / 2)),
        includeChannelDetails: true,
      }),
    ]);

    return interleaveFeeds(primaryFeed, blendedFeed, maxResults);
  }

  return searchYouTubeVideos({
    query: category,
    regionCode,
    order: "relevance",
    maxResults,
    includeChannelDetails: true,
  });
}

export async function getRecommendedVideos({
  video,
  regionCode = "IN",
  maxResults = 16,
}) {
  const titlePart = video?.title ? String(video.title).slice(0, 80) : "";
  const channelPart = video?.channel || "";
  const query = `${titlePart} ${channelPart}`.trim() || "trending videos";

  const items = await searchYouTubeVideos({
    query,
    regionCode,
    order: "relevance",
    maxResults: Math.max(maxResults + 4, 18),
    includeChannelDetails: true,
  });

  return items
    .filter((item) => item.videoId !== video?.videoId && item.id !== video?.id)
    .slice(0, maxResults);
}
