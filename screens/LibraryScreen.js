import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  Image, TouchableOpacity, SafeAreaView, StatusBar,
  Alert, Modal, Pressable, PermissionsAndroid, Platform,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { launchCamera } from "react-native-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { getWatchHistory } from "../services/historyStorage";

const history = [
  { id: "h1", title: "Trying new features....", channel: "Edutrack", duration: "3:11:46", thumbnail: "https://img.youtube.com/vi/jNQXAC9IVRw/default.jpg" },
  { id: "h2", title: "Basic Figma Tutorial...", channel: "ComputerTechie", duration: "20:14", thumbnail: "https://img.youtube.com/vi/dGcsHMXbSOA/default.jpg" },
  { id: "h3", title: "Full Stack web deve...", channel: "Techman", duration: "1:23:00", thumbnail: "https://img.youtube.com/vi/pQN-pnXPaVg/default.jpg" },
];

const PLAYLISTS_STORAGE_KEY = "@youtube_clone_playlists";

const menuItems = [
  { icon: "▶", label: "Your videos" },
  { icon: "⬇", label: "Downloads" },
  { icon: "🎬", label: "Films" },
];

export default function LibraryScreen({ navigation }) {
  const isFocused = useIsFocused();
  const topInset = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;
  const [isCreateMenuVisible, setIsCreateMenuVisible] = useState(false);
  const [historyVideos, setHistoryVideos] = useState(history);
  const [playlists, setPlaylists] = useState([]);
  const [isCreatePlaylistVisible, setIsCreatePlaylistVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isAddToPlaylistVisible, setIsAddToPlaylistVisible] = useState(false);
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [isPlaylistDetailVisible, setIsPlaylistDetailVisible] = useState(false);

  useEffect(() => {
    const loadPlaylists = async () => {
      try {
        const raw = await AsyncStorage.getItem(PLAYLISTS_STORAGE_KEY);
        if (raw) {
          setPlaylists(JSON.parse(raw));
        } else {
          const defaults = [
            { id: "p1", title: "Liked videos", privacy: "Private", videos: [history[0]] },
            { id: "p2", title: "Watch Later", privacy: "Private", videos: [history[1]] },
          ];
          setPlaylists(defaults);
          await AsyncStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(defaults));
        }
      } catch {
        setPlaylists([]);
      }
    };

    loadPlaylists();
  }, []);

  useEffect(() => {
    if (!isFocused) return;

    const loadHistory = async () => {
      const saved = await getWatchHistory();
      if (saved.length) {
        setHistoryVideos(saved);
      } else {
        setHistoryVideos(history);
      }
    };
    loadHistory();
  }, [isFocused]);

  const persistPlaylists = async (nextPlaylists) => {
    setPlaylists(nextPlaylists);
    await AsyncStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(nextPlaylists));
  };

  const createPlaylist = async () => {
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

    const next = [
      {
        id: `pl-${Date.now()}`,
        title: name,
        privacy: "Private",
        videos: [],
      },
      ...playlists,
    ];
    await persistPlaylists(next);
    setNewPlaylistName("");
    setIsCreatePlaylistVisible(false);
  };

  const openAddToPlaylist = (video) => {
    setSelectedVideo(video);
    setIsAddToPlaylistVisible(true);
  };

  const addVideoToPlaylist = async (playlistId) => {
    if (!selectedVideo) return;
    const next = playlists.map((playlist) => {
      if (playlist.id !== playlistId) return playlist;
      const already = (playlist.videos || []).some((v) => v.id === selectedVideo.id);
      if (already) return playlist;
      return { ...playlist, videos: [selectedVideo, ...(playlist.videos || [])] };
    });
    await persistPlaylists(next);
    setIsAddToPlaylistVisible(false);
    setSelectedVideo(null);
    Alert.alert("Added", "Video added to playlist.");
  };

  const removeFromPlaylist = async (playlistId, videoId) => {
    const next = playlists.map((playlist) =>
      playlist.id === playlistId
        ? { ...playlist, videos: (playlist.videos || []).filter((v) => v.id !== videoId) }
        : playlist,
    );
    await persistPlaylists(next);
    setSelectedPlaylist((prev) =>
      prev && prev.id === playlistId
        ? {
            ...prev,
            videos: (prev.videos || []).filter((v) => v.id !== videoId),
          }
        : prev,
    );
  };

  const playlistCards = useMemo(
    () =>
      playlists.map((pl) => ({
        ...pl,
        count: String((pl.videos || []).length),
        thumbnail:
          pl.videos?.[0]?.thumbnail || "https://img.youtube.com/vi/jNQXAC9IVRw/default.jpg",
      })),
    [playlists],
  );

  const requestCreatorPermissions = async () => {
    if (Platform.OS !== "android") {
      return true;
    }

    const cameraStatus = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: "Camera access needed",
        message: "Allow camera access to go live, shoot videos, and create shorts.",
        buttonPositive: "Allow",
      },
    );

    const audioStatus = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: "Microphone access needed",
        message: "Allow microphone access so your captured videos include audio.",
        buttonPositive: "Allow",
      },
    );

    const granted =
      cameraStatus === PermissionsAndroid.RESULTS.GRANTED &&
      audioStatus === PermissionsAndroid.RESULTS.GRANTED;

    if (!granted) {
      Alert.alert(
        "Permission required",
        "Camera and microphone permissions are required to continue.",
      );
    }

    return granted;
  };

  const handleGoLive = async () => {
    const granted = await requestCreatorPermissions();
    if (!granted) return;

    setIsCreateMenuVisible(false);
    Alert.alert(
      "Go live",
      "Permissions granted. Continue to open camera for live setup?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: () => {
            setTimeout(async () => {
              const response = await launchCamera({
                mediaType: "video",
                videoQuality: "high",
                durationLimit: 0,
                cameraType: "front",
              });

              if (response.didCancel) return;
              if (response.errorCode) {
                Alert.alert("Camera error", response.errorMessage || "Unable to open camera.");
              }
            }, 0);
          },
        },
      ],
    );
  };

  const handleShootVideo = async () => {
    const granted = await requestCreatorPermissions();
    if (!granted) return;

    setIsCreateMenuVisible(false);
    Alert.alert(
      "Upload video",
      "Permissions granted. Continue to open camera and record a video?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: () => {
            setTimeout(async () => {
              const response = await launchCamera({
                mediaType: "video",
                videoQuality: "high",
                durationLimit: 600,
              });

              if (response.didCancel) return;
              if (response.errorCode) {
                Alert.alert("Camera error", response.errorMessage || "Unable to open camera.");
                return;
              }

              Alert.alert("Video captured", "Your video is ready for upload.");
            }, 0);
          },
        },
      ],
    );
  };

  const handleShootShort = async () => {
    const granted = await requestCreatorPermissions();
    if (!granted) return;

    setIsCreateMenuVisible(false);
    Alert.alert(
      "Create a short",
      "Permissions granted. Continue to open camera and record a short?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: () => {
            setTimeout(async () => {
              const response = await launchCamera({
                mediaType: "video",
                videoQuality: "high",
                durationLimit: 60,
              });

              if (response.didCancel) return;
              if (response.errorCode) {
                Alert.alert("Camera error", response.errorMessage || "Unable to open camera.");
                return;
              }

              Alert.alert("Short captured", "Your short is ready to publish.");
            }, 0);
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset }]}>
        <Text style={styles.headerTitle}>You</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Notifications")}><Icon name="notifications-outline" color="#fff" size={20} /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Search")}><Icon name="search" color="#fff" size={20} /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><Icon name="settings-outline" color="#fff" size={20} /></TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Profile */}
        <View style={styles.profileRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>S</Text>
          </View>
          <View>
            <Text style={styles.profileName}>Your Name</Text>
            <Text style={styles.profileHandle}>@YourName2344  •  <Text style={styles.viewChannel}>View Channel &gt;</Text></Text>
          </View>
        </View>

        {/* History */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>History</Text>
          <TouchableOpacity><Text style={styles.viewAll}>View all</Text></TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.historyRow}>
          {historyVideos.map((v) => (
            <TouchableOpacity key={v.id} style={styles.historyCard}
              onPress={() => navigation.navigate("Player", { video: v })}>
              <View style={styles.historyThumbWrap}>
                <Image source={{ uri: v.thumbnail }} style={styles.historyThumb} />
                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>{v.duration}</Text>
                </View>
              </View>
              <Text style={styles.historyTitle} numberOfLines={2}>{v.title}</Text>
              <Text style={styles.historyChannel}>{v.channel}</Text>
              <TouchableOpacity style={styles.saveToPlaylistBtn} onPress={() => openAddToPlaylist(v)}>
                <Text style={styles.saveToPlaylistText}>Save to playlist</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Playlists */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Playlists</Text>
          <View style={styles.playlistActions}>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setIsCreatePlaylistVisible(true)}
            >
              <Text style={styles.addBtnText}>＋</Text>
            </TouchableOpacity>
            <TouchableOpacity><Text style={styles.viewAll}>View all</Text></TouchableOpacity>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playlistRow}>
          {playlistCards.map((pl) => (
            <TouchableOpacity
              key={pl.id}
              style={styles.playlistCard}
              onPress={() => {
                setSelectedPlaylist(pl);
                setIsPlaylistDetailVisible(true);
              }}
            >
              <View style={styles.playlistThumbWrap}>
                <Image source={{ uri: pl.thumbnail }} style={styles.playlistThumb} />
                <View style={styles.playlistOverlay}>
                  <Text style={styles.playlistCount}>{pl.count}</Text>
                </View>
              </View>
              <Text style={styles.playlistTitle}>{pl.title}</Text>
              <Text style={styles.playlistPrivacy}>{pl.privacy}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {menuItems.map((item) => (
            <TouchableOpacity key={item.label} style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Text style={styles.menuIconText}>{item.icon}</Text>
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Nav */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("Home")}>
          <Icon name="home-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="flash-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Shorts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => setIsCreateMenuVisible(true)}>
          <Icon name="add-outline" color="#aaa" size={22} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate("Subscriptions")}
        >
          <Icon name="albums-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Subscriptions</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="person" color="#fff" size={20} />
          <Text style={[styles.navLabel, styles.navLabelActive]}>You</Text>
        </TouchableOpacity>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={isCreateMenuVisible}
        onRequestClose={() => setIsCreateMenuVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setIsCreateMenuVisible(false)}>
          <Pressable style={styles.createSheet} onPress={() => {}}>
            <Text style={styles.createTitle}>Create</Text>

            <TouchableOpacity style={styles.createAction} onPress={handleGoLive}>
              <Icon name="radio-outline" color="#ff4d4f" size={20} />
              <View style={styles.createActionTextWrap}>
                <Text style={styles.createActionTitle}>Go live</Text>
                <Text style={styles.createActionSub}>Start live stream from camera</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.createAction} onPress={handleShootVideo}>
              <Icon name="videocam-outline" color="#fff" size={20} />
              <View style={styles.createActionTextWrap}>
                <Text style={styles.createActionTitle}>Upload video</Text>
                <Text style={styles.createActionSub}>Record a full video with camera</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.createAction} onPress={handleShootShort}>
              <Icon name="flash-outline" color="#fff" size={20} />
              <View style={styles.createActionTextWrap}>
                <Text style={styles.createActionTitle}>Create a short</Text>
                <Text style={styles.createActionSub}>Capture a vertical short video</Text>
              </View>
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
              <TouchableOpacity style={styles.primaryAction} onPress={createPlaylist}>
                <Text style={styles.primaryActionText}>Create</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={isAddToPlaylistVisible}
        onRequestClose={() => setIsAddToPlaylistVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setIsAddToPlaylistVisible(false)}>
          <Pressable style={styles.smallSheet} onPress={() => {}}>
            <Text style={styles.createTitle}>Save to playlist</Text>
            {(playlists || []).map((playlist) => (
              <TouchableOpacity
                key={playlist.id}
                style={styles.playlistPickerItem}
                onPress={() => addVideoToPlaylist(playlist.id)}
              >
                <Text style={styles.playlistPickerTitle}>{playlist.title}</Text>
                <Text style={styles.playlistPickerMeta}>{(playlist.videos || []).length} videos</Text>
              </TouchableOpacity>
            ))}
            {!playlists.length && (
              <Text style={styles.emptyPickerText}>Create a playlist first.</Text>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        animationType="slide"
        transparent
        visible={isPlaylistDetailVisible}
        onRequestClose={() => setIsPlaylistDetailVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setIsPlaylistDetailVisible(false)}>
          <Pressable style={styles.largeSheet} onPress={() => {}}>
            <Text style={styles.createTitle}>{selectedPlaylist?.title || "Playlist"}</Text>
            <ScrollView style={styles.playlistDetailScroll}>
              {(selectedPlaylist?.videos || []).map((video) => (
                <View key={video.id} style={styles.playlistVideoRow}>
                  <Image source={{ uri: video.thumbnail }} style={styles.playlistVideoThumb} />
                  <View style={styles.playlistVideoMeta}>
                    <Text style={styles.playlistVideoTitle} numberOfLines={2}>
                      {video.title}
                    </Text>
                    <Text style={styles.playlistVideoChannel}>{video.channel}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => removeFromPlaylist(selectedPlaylist.id, video.id)}
                  >
                    <Icon name="trash-outline" size={18} color="#ff6666" />
                  </TouchableOpacity>
                </View>
              ))}
              {!selectedPlaylist?.videos?.length && (
                <Text style={styles.emptyPickerText}>No videos in this playlist yet.</Text>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0f0f0f" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#fff" },
  headerIcons: { flexDirection: "row", gap: 12 },
  iconBtn: { padding: 4 },
  iconText: { fontSize: 20 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, paddingVertical: 16 },
  avatarCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#3ea6ff", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontWeight: "bold", fontSize: 26 },
  profileName: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  profileHandle: { color: "#aaa", fontSize: 13, marginTop: 2 },
  viewChannel: { color: "#3ea6ff" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  viewAll: { color: "#aaa", fontSize: 13, borderWidth: 0.5, borderColor: "#555", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  historyRow: { paddingLeft: 16, marginBottom: 8 },
  historyCard: { width: 160, marginRight: 12 },
  historyThumbWrap: { position: "relative" },
  historyThumb: { width: 160, height: 90, borderRadius: 8, backgroundColor: "#333" },
  durationBadge: { position: "absolute", bottom: 6, right: 6, backgroundColor: "rgba(0,0,0,0.85)", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  durationText: { color: "#fff", fontSize: 11, fontWeight: "bold" },
  historyTitle: { color: "#fff", fontSize: 13, marginTop: 6 },
  historyChannel: { color: "#aaa", fontSize: 12, marginTop: 2 },
  saveToPlaylistBtn: {
    marginTop: 8,
    backgroundColor: "#252525",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  saveToPlaylistText: { color: "#ddd", fontSize: 11 },
  playlistActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  addBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#272727", alignItems: "center", justifyContent: "center" },
  addBtnText: { color: "#fff", fontSize: 18, lineHeight: 20 },
  playlistRow: { paddingLeft: 16, marginBottom: 8 },
  playlistCard: { width: 140, marginRight: 12 },
  playlistThumbWrap: { position: "relative" },
  playlistThumb: { width: 140, height: 90, borderRadius: 8, backgroundColor: "#333" },
  playlistOverlay: { position: "absolute", bottom: 0, right: 0, width: 44, height: "100%", backgroundColor: "rgba(0,0,0,0.7)", borderTopRightRadius: 8, borderBottomRightRadius: 8, alignItems: "center", justifyContent: "center" },
  playlistCount: { color: "#fff", fontSize: 13, fontWeight: "bold" },
  playlistTitle: { color: "#fff", fontSize: 13, marginTop: 6 },
  playlistPrivacy: { color: "#aaa", fontSize: 12, marginTop: 2 },
  menuSection: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 20, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: "#222" },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#272727", alignItems: "center", justifyContent: "center" },
  menuIconText: { fontSize: 18 },
  menuLabel: { color: "#fff", fontSize: 16 },
  bottomNav: { flexDirection: "row", backgroundColor: "#0f0f0f", borderTopWidth: 0.5, borderTopColor: "#333", paddingVertical: 8 },
  navItem: { flex: 1, alignItems: "center", gap: 2 },
  navIcon: { fontSize: 20 },
  navLabel: { color: "#aaa", fontSize: 10 },
  navLabelActive: { color: "#fff" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  createSheet: {
    backgroundColor: "#1a1a1a",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: "#2a2a2a",
  },
  createTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 12 },
  createAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  createActionTextWrap: { flex: 1 },
  createActionTitle: { color: "#fff", fontSize: 15, fontWeight: "600" },
  createActionSub: { color: "#aaa", fontSize: 12, marginTop: 2 },
  smallSheet: {
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  largeSheet: {
    backgroundColor: "#1a1a1a",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    minHeight: 280,
    maxHeight: "78%",
    borderTopWidth: 1,
    borderColor: "#2a2a2a",
  },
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
  playlistPickerItem: {
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2a2a2a",
  },
  playlistPickerTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  playlistPickerMeta: { color: "#888", fontSize: 12, marginTop: 2 },
  emptyPickerText: { color: "#888", fontSize: 13, marginTop: 10, marginBottom: 4 },
  playlistVideoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2a2a2a",
  },
  playlistVideoThumb: { width: 96, height: 54, borderRadius: 6, backgroundColor: "#333" },
  playlistVideoMeta: { flex: 1 },
  playlistVideoTitle: { color: "#fff", fontSize: 13, fontWeight: "500" },
  playlistVideoChannel: { color: "#aaa", fontSize: 12, marginTop: 2 },
  playlistDetailScroll: { maxHeight: 420 },
});