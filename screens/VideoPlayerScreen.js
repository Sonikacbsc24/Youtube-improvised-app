import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, Image, ScrollView,
  TouchableOpacity, SafeAreaView, StatusBar, ActivityIndicator, Linking,
  Modal, Pressable, Alert, TextInput,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { getRecommendedVideos } from "../services/youtubeApi";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addVideoToHistory } from "../services/historyStorage";

const PLAYLISTS_STORAGE_KEY = "@youtube_clone_playlists";
const DEFAULT_VIDEO = {
  title: "Figma Design Tutorial – Full Beginner to Pro",
  channel: "DesignMaster",
  views: "1.2M views",
  time: "3 days ago",
  thumbnail: "https://img.youtube.com/vi/jNQXAC9IVRw/0.jpg",
  videoId: "jNQXAC9IVRw",
};

export default function VideoPlayerScreen({ navigation, route }) {
  const video = route?.params?.video ?? DEFAULT_VIDEO;

  const [liked, setLiked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [suggestedVideos, setSuggestedVideos] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [playlists, setPlaylists] = useState([]);
  const [isSaveModalVisible, setIsSaveModalVisible] = useState(false);
  const [isCreatePlaylistVisible, setIsCreatePlaylistVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const videoId = video.videoId || "jNQXAC9IVRw";
  const openInYouTube = async () => {
    const appUrl = `vnd.youtube://${videoId}`;
    const webUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const canOpenApp = await Linking.canOpenURL(appUrl);
    await Linking.openURL(canOpenApp ? appUrl : webUrl);
  };
  const videoSnapshot = useMemo(
    () => ({
      id: video.id,
      videoId,
      title: video.title,
      channel: video.channel,
      regionCode: video.regionCode,
      thumbnail: video.thumbnail,
      duration: video.duration,
    }),
    [
      video.id,
      videoId,
      video.title,
      video.channel,
      video.regionCode,
      video.thumbnail,
      video.duration,
    ],
  );

  useEffect(() => {
    let isMounted = true;

    const loadRecommendations = async () => {
      try {
        setLoadingSuggestions(true);
        setSuggestionsError("");
        const items = await getRecommendedVideos({
          video: videoSnapshot,
          regionCode: videoSnapshot.regionCode || "IN",
          maxResults: 14,
        });
        if (isMounted) {
          setSuggestedVideos(items);
        }
      } catch (error) {
        if (isMounted) {
          setSuggestedVideos([]);
          setSuggestionsError(error.message || "Unable to load recommended videos.");
        }
      } finally {
        if (isMounted) {
          setLoadingSuggestions(false);
        }
      }
    };

    loadRecommendations();
    return () => {
      isMounted = false;
    };
  }, [videoSnapshot]);

  useEffect(() => {
    addVideoToHistory(videoSnapshot).catch(() => {});
  }, [videoSnapshot]);

  useEffect(() => {
    const loadPlaylists = async () => {
      try {
        const raw = await AsyncStorage.getItem(PLAYLISTS_STORAGE_KEY);
        if (raw) {
          setPlaylists(JSON.parse(raw));
        } else {
          setPlaylists([]);
        }
      } catch {
        setPlaylists([]);
      }
    };
    loadPlaylists();
  }, []);

  const persistPlaylists = async (nextPlaylists) => {
    setPlaylists(nextPlaylists);
    await AsyncStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(nextPlaylists));
  };

  const normalizeVideoForPlaylist = (item) => ({
    id: item.id || item.videoId || `video-${Date.now()}`,
    videoId: item.videoId || item.id || "",
    title: item.title || "Untitled video",
    channel: item.channel || "Unknown channel",
    thumbnail: item.thumbnail || "https://img.youtube.com/vi/jNQXAC9IVRw/default.jpg",
    duration: item.duration || "0:00",
    views: item.views || "0 views",
    time: item.time || "just now",
  });

  const saveCurrentVideoToPlaylist = async (playlistId) => {
    const normalized = normalizeVideoForPlaylist(video);
    const next = playlists.map((playlist) => {
      if (playlist.id !== playlistId) return playlist;
      const exists = (playlist.videos || []).some((v) => v.id === normalized.id);
      if (exists) return playlist;
      return { ...playlist, videos: [normalized, ...(playlist.videos || [])] };
    });
    await persistPlaylists(next);
    setIsSaveModalVisible(false);
    Alert.alert("Saved", "Video added to playlist.");
  };

  const createPlaylistAndSave = async () => {
    const name = newPlaylistName.trim();
    if (!name) {
      Alert.alert("Playlist name required", "Please enter a playlist name.");
      return;
    }
    const exists = playlists.some((p) => p.title.toLowerCase() === name.toLowerCase());
    if (exists) {
      Alert.alert("Already exists", "A playlist with this name already exists.");
      return;
    }

    const normalized = normalizeVideoForPlaylist(video);
    const newPlaylist = {
      id: `pl-${Date.now()}`,
      title: name,
      privacy: "Private",
      videos: [normalized],
    };
    const next = [newPlaylist, ...playlists];
    await persistPlaylists(next);
    setNewPlaylistName("");
    setIsCreatePlaylistVisible(false);
    setIsSaveModalVisible(false);
    Alert.alert("Created", "Playlist created and video saved.");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />

      {/* Player Area */}
      <View style={styles.playerArea}>
        <Image source={{ uri: video.thumbnail }} style={styles.playerImage} />
        <View style={styles.playOverlay}>
          <TouchableOpacity style={styles.playBtn} onPress={openInYouTube}>
            <Icon name="play" color="#fff" size={22} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.openYoutubeBtn} onPress={openInYouTube}>
            <Text style={styles.openYoutubeBtnText}>Open in YouTube</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        {/* Title & Info */}
        <View style={styles.videoHeader}>
          <Text style={styles.videoTitle}>{video.title}</Text>
          <View style={styles.videoMeta}>
            <Text style={styles.metaText}>{video.views || "1.2M views"}  •  {video.time || "3 days ago"}</Text>
            <TouchableOpacity>
              <Icon name="ellipsis-vertical" color="#aaa" size={16} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.actionsRow} contentContainerStyle={styles.actionsContent}>
          <TouchableOpacity style={[styles.actionBtn, liked && styles.actionBtnActive]} onPress={() => setLiked(!liked)}>
            <Icon name="thumbs-up-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>{liked ? "Liked" : "12K"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <Icon name="thumbs-down-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>Dislike</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <Icon name="arrow-redo-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <Icon name="download-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>Download</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setIsSaveModalVisible(true)}>
            <Icon name="bookmark-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <Icon name="cut-outline" size={16} color="#fff" />
            <Text style={styles.actionLabel}>Clip</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Channel Row */}
        <View style={styles.channelRow}>
          <View style={styles.channelAvatar}>
            {video.channelAvatar ? (
              <Image source={{ uri: video.channelAvatar }} style={styles.channelAvatarImage} />
            ) : (
              <Text style={styles.channelAvatarText}>{(video.channel || "D")[0]}</Text>
            )}
          </View>
          <View style={styles.channelInfo}>
            <Text style={styles.channelName}>{video.channel || "DesignMaster"}</Text>
            {!!video.channelSubs && video.channelSubs !== "0 subscribers" ? (
              <Text style={styles.channelSubs}>{video.channelSubs}</Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={[styles.subBtn, subscribed && styles.subBtnActive]}
            onPress={() => setSubscribed(!subscribed)}
          >
            <Text style={[styles.subBtnText, subscribed && styles.subBtnTextActive]}>
              {subscribed ? "Subscribed" : "Subscribe"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Description */}
        <TouchableOpacity style={styles.descBox} onPress={() => setDescExpanded(!descExpanded)}>
          <Text style={styles.descText} numberOfLines={descExpanded ? undefined : 2}>
            Learn everything about Figma in this comprehensive tutorial. From basic shapes to complex components and auto layout, this video covers all you need to start designing like a pro.
          </Text>
          <Text style={styles.descToggle}>{descExpanded ? "Show less" : "...more"}</Text>
        </TouchableOpacity>

        {/* Suggested Videos */}
        <Text style={styles.suggestedTitle}>Up next</Text>
        {loadingSuggestions && (
          <ActivityIndicator color="#3ea6ff" size="small" style={styles.suggestionsLoader} />
        )}
        {!!suggestionsError && <Text style={styles.suggestionsError}>{suggestionsError}</Text>}
        {suggestedVideos.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={styles.suggestedCard}
            onPress={() => navigation.push("Player", { video: v })}
          >
            <View style={styles.suggestedThumbWrap}>
              <Image source={{ uri: v.thumbnail }} style={styles.suggestedThumb} />
              <View style={styles.durationBadge}>
                <Text style={styles.durationText}>{v.duration}</Text>
              </View>
            </View>
            <View style={styles.suggestedInfo}>
              <Text style={styles.suggestedVideoTitle} numberOfLines={2}>{v.title}</Text>
              <Text style={styles.suggestedVideoSub}>{v.channel}</Text>
              <Text style={styles.suggestedVideoSub}>{v.views} • {v.time}</Text>
            </View>
            <TouchableOpacity>
              <Text style={styles.moreText}>⋮</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
        {!loadingSuggestions && suggestedVideos.length === 0 && !suggestionsError && (
          <Text style={styles.noSuggestionsText}>No recommendations found yet.</Text>
        )}
        <View style={styles.footerGap} />
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={isSaveModalVisible}
        onRequestClose={() => setIsSaveModalVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setIsSaveModalVisible(false)}>
          <Pressable style={styles.smallSheet} onPress={() => {}}>
            <Text style={styles.createTitle}>Save to playlist</Text>
            {playlists.map((playlist) => (
              <TouchableOpacity
                key={playlist.id}
                style={styles.playlistPickerItem}
                onPress={() => saveCurrentVideoToPlaylist(playlist.id)}
              >
                <Text style={styles.playlistPickerTitle}>{playlist.title}</Text>
                <Text style={styles.playlistPickerMeta}>{(playlist.videos || []).length} videos</Text>
              </TouchableOpacity>
            ))}
            {!playlists.length && (
              <Text style={styles.emptyPickerText}>No playlists yet. Create one now.</Text>
            )}
            <TouchableOpacity
              style={styles.createPlaylistBtn}
              onPress={() => setIsCreatePlaylistVisible(true)}
            >
              <Text style={styles.createPlaylistBtnText}>+ New playlist</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={isCreatePlaylistVisible}
        onRequestClose={() => setIsCreatePlaylistVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setIsCreatePlaylistVisible(false)}>
          <Pressable style={styles.smallSheet} onPress={() => {}}>
            <Text style={styles.createTitle}>Create playlist</Text>
            <TextInput
              style={styles.input}
              placeholder="Playlist name"
              placeholderTextColor="#777"
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
            />
            <View style={styles.rowActions}>
              <TouchableOpacity
                style={styles.secondaryAction}
                onPress={() => setIsCreatePlaylistVisible(false)}
              >
                <Text style={styles.secondaryActionText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryAction} onPress={createPlaylistAndSave}>
                <Text style={styles.primaryActionText}>Create</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0f0f0f" },
  playerArea: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", position: "relative", justifyContent: "center", alignItems: "center" },
  playerImage: { width: "100%", height: "100%", opacity: 0.9 },
  playOverlay: { position: "absolute", alignItems: "center", justifyContent: "center", gap: 14 },
  playBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  openYoutubeBtn: {
    backgroundColor: "#ff0000",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  openYoutubeBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  content: { flex: 1 },
  videoHeader: { paddingHorizontal: 14, paddingTop: 12 },
  videoTitle: { color: "#fff", fontSize: 16, fontWeight: "500", lineHeight: 22 },
  videoMeta: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  metaText: { color: "#aaa", fontSize: 13 },
  actionsRow: { marginVertical: 12 },
  actionsContent: { paddingHorizontal: 12, gap: 8 },
  actionBtn: { alignItems: "center", backgroundColor: "#272727", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", gap: 6 },
  actionBtnActive: { backgroundColor: "#333" },
  actionIcon: { fontSize: 16 },
  actionLabel: { color: "#fff", fontSize: 13 },
  channelRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, gap: 12, borderTopWidth: 0.5, borderTopColor: "#222" },
  channelAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#3ea6ff", alignItems: "center", justifyContent: "center" },
  channelAvatarImage: { width: "100%", height: "100%", borderRadius: 20 },
  channelAvatarText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  channelInfo: { flex: 1 },
  channelName: { color: "#fff", fontWeight: "500", fontSize: 14 },
  channelSubs: { color: "#aaa", fontSize: 12, marginTop: 2 },
  subBtn: { backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  subBtnActive: { backgroundColor: "#272727" },
  subBtnText: { color: "#0f0f0f", fontWeight: "bold", fontSize: 13 },
  subBtnTextActive: { color: "#fff" },
  descBox: { marginHorizontal: 14, marginVertical: 10, backgroundColor: "#1c1c1c", borderRadius: 10, padding: 12 },
  descText: { color: "#ccc", fontSize: 13, lineHeight: 20 },
  descToggle: { color: "#fff", fontWeight: "500", marginTop: 4, fontSize: 13 },
  suggestedTitle: { color: "#fff", fontSize: 16, fontWeight: "bold", paddingHorizontal: 14, marginBottom: 10, marginTop: 4 },
  suggestedCard: { flexDirection: "row", paddingHorizontal: 14, marginBottom: 14, gap: 10 },
  suggestedThumbWrap: { position: "relative" },
  suggestedThumb: { width: 160, height: 90, borderRadius: 8, backgroundColor: "#333" },
  durationBadge: { position: "absolute", bottom: 6, right: 6, backgroundColor: "rgba(0,0,0,0.85)", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  durationText: { color: "#fff", fontSize: 11, fontWeight: "bold" },
  suggestedInfo: { flex: 1 },
  suggestedVideoTitle: { color: "#fff", fontSize: 13, fontWeight: "500" },
  suggestedVideoSub: { color: "#aaa", fontSize: 12, marginTop: 3 },
  moreText: { color: "#aaa", fontSize: 18 },
  suggestionsLoader: { marginBottom: 10 },
  suggestionsError: { color: "#ff5555", fontSize: 12, paddingHorizontal: 14, marginBottom: 8 },
  noSuggestionsText: { color: "#aaa", fontSize: 12, paddingHorizontal: 14, marginBottom: 8 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  smallSheet: {
    backgroundColor: "#1a1a1a",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderColor: "#2a2a2a",
  },
  createTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 12 },
  playlistPickerItem: {
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2a2a2a",
  },
  playlistPickerTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  playlistPickerMeta: { color: "#888", fontSize: 12, marginTop: 2 },
  emptyPickerText: { color: "#888", fontSize: 13, marginTop: 8, marginBottom: 10 },
  createPlaylistBtn: {
    marginTop: 12,
    backgroundColor: "#3ea6ff",
    borderRadius: 10,
    alignItems: "center",
    paddingVertical: 10,
  },
  createPlaylistBtnText: { color: "#08131d", fontWeight: "700", fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: "#333",
    backgroundColor: "#111",
    color: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  rowActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  secondaryAction: {
    backgroundColor: "#2a2a2a",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryActionText: { color: "#ddd", fontSize: 13 },
  primaryAction: {
    backgroundColor: "#3ea6ff",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  primaryActionText: { color: "#08131d", fontWeight: "700", fontSize: 13 },
  footerGap: { height: 24 },
});