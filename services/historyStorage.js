import AsyncStorage from "@react-native-async-storage/async-storage";

const WATCH_HISTORY_STORAGE_KEY = "@youtube_clone_watch_history";
const MAX_HISTORY_ITEMS = 100;

function normalizeVideo(item) {
  return {
    id: item?.id || item?.videoId || `video-${Date.now()}`,
    videoId: item?.videoId || item?.id || "",
    title: item?.title || "Untitled video",
    channel: item?.channel || "Unknown channel",
    thumbnail: item?.thumbnail || "https://img.youtube.com/vi/jNQXAC9IVRw/default.jpg",
    duration: item?.duration || "0:00",
    views: item?.views || "0 views",
    time: item?.time || "just now",
  };
}

export async function getWatchHistory() {
  try {
    const raw = await AsyncStorage.getItem(WATCH_HISTORY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addVideoToHistory(video) {
  const normalized = normalizeVideo(video);
  const current = await getWatchHistory();
  const withoutSame = current.filter(
    (item) => item.id !== normalized.id && item.videoId !== normalized.videoId,
  );
  const next = [normalized, ...withoutSame].slice(0, MAX_HISTORY_ITEMS);
  await AsyncStorage.setItem(WATCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
  return next;
}
