import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  PermissionsAndroid,
  Platform,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { launchCamera } from "react-native-image-picker";
import { getHomeVideos } from "../services/youtubeApi";

const categories = ["All", "Music", "Mixes", "Podcasts", "Hip-hop", "Gaming", "News"];

export default function HomeScreen({ navigation }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isCreateMenuVisible, setIsCreateMenuVisible] = useState(false);
  const topInset = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;

  useEffect(() => {
    let isMounted = true;

    const loadHomeVideos = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        const items = await getHomeVideos({
          category: activeCategory,
          regionCode: "IN",
          maxResults: 18,
        });
        if (isMounted) {
          setVideos(items);
        }
      } catch (error) {
        if (isMounted) {
          setVideos([]);
          setErrorMessage(error.message || "Unable to load videos.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadHomeVideos();
    return () => {
      isMounted = false;
    };
  }, [activeCategory]);

  const shorts = useMemo(() => videos.slice(0, 8), [videos]);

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
        <View style={styles.logoContainer}>
          <Icon name="logo-youtube" color="#ff0000" size={24} />
          <Text style={styles.logoText}>YouTube</Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Notifications")}>
            <Icon name="notifications-outline" color="#fff" size={22} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.iconBtn}
            onPress={() => navigation.navigate("Search")}
          >
            <Icon name="search" color="#fff" size={22} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarCircle}
            onPress={() => navigation.navigate("Library")}
          >
            <Text style={styles.avatarText}>S</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Pills */}
      <View style={styles.categoryBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContent}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryPill, activeCategory === cat && styles.categoryPillActive]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text style={[styles.categoryText, activeCategory === cat && styles.categoryTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Shorts Section */}
        <View style={styles.shortsSection}>
          <View style={styles.sectionHeader}>
            <Icon name="flash" color="#ff0000" size={18} />
            <Text style={styles.sectionTitle}>Shorts</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.shortsRow}>
            {shorts.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={styles.shortCard}
                onPress={() => navigation.navigate("Player", { video: s })}
              >
                <Image source={{ uri: s.thumbnail }} style={styles.shortThumb} />
                <Text style={styles.shortTitle} numberOfLines={2}>{s.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Video Feed */}
        {loading && <ActivityIndicator color="#3ea6ff" size="small" style={styles.loadingIndicator} />}
        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
        {videos.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.card}
            onPress={() => navigation.navigate("Player", { video: item })}
          >
            <View style={styles.thumbContainer}>
              <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
              <View style={styles.durationBadge}>
                <Text style={styles.durationText}>{item.duration}</Text>
              </View>
            </View>
            <View style={styles.videoInfo}>
              <View style={styles.channelAvatar}>
                {item.channelAvatar ? (
                  <Image source={{ uri: item.channelAvatar }} style={styles.channelAvatarImage} />
                ) : (
                  <Text style={styles.channelAvatarText}>{item.channel[0]}</Text>
                )}
              </View>
              <View style={styles.videoMeta}>
                <Text style={styles.videoTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.videoSub}>{item.channel}</Text>
                {!!item.channelSubs && item.channelSubs !== "0 subscribers" && (
                  <Text style={styles.videoSub}>{item.channelSubs}</Text>
                )}
                <Text style={styles.videoSub}>{item.views} • {item.time}</Text>
              </View>
              <TouchableOpacity style={styles.moreBtn}>
                <Icon name="ellipsis-vertical" color="#fff" size={16} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
        {!loading && videos.length === 0 && !errorMessage && (
          <Text style={styles.emptyText}>No videos available for this category yet.</Text>
        )}
      </ScrollView>

      {/* Bottom Nav */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="home" color="#fff" size={20} />
          <Text style={[styles.navLabel, styles.navLabelActive]}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="flash-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Shorts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => setIsCreateMenuVisible(true)}>
          <View style={styles.plusBtn}>
            <Text style={styles.plusIcon}>+</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate("Subscriptions")}
        >
          <Icon name="albums-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Subscriptions</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("Library")}>
          <Icon name="person-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>You</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0f0f0f" },
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    paddingHorizontal: 16, 
    paddingVertical: 8,
    backgroundColor: "#0f0f0f"
  },
  logoContainer: { flexDirection: "row", alignItems: "center" },
  logoIcon: { color: "#ff0000", fontSize: 22, marginRight: 4 },
  logoText: { fontSize: 20, fontWeight: "bold", color: "#fff", letterSpacing: -1 },
  headerIcons: { flexDirection: "row", alignItems: "center", gap: 18 },
  iconBtn: { padding: 2 },
  iconText: { fontSize: 22 },
  avatarCircle: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    backgroundColor: "#3ea6ff", 
    alignItems: "center", 
    justifyContent: "center" 
  },
  avatarText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
  
  categoryBarContainer: { 
    borderBottomWidth: 0.5, 
    borderBottomColor: "#333",
    paddingBottom: 8
  },
  categoryContent: { paddingHorizontal: 12, gap: 8, flexDirection: "row" },
  categoryPill: { 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 8, 
    backgroundColor: "#272727" 
  },
  categoryPillActive: { backgroundColor: "#fff" },
  categoryText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  categoryTextActive: { color: "#0f0f0f" },

  shortsSection: { paddingVertical: 12, borderBottomWidth: 4, borderBottomColor: "#272727" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  shortsIcon: { color: "#ff0000", fontSize: 18 },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  shortsRow: { paddingLeft: 16 },
  shortCard: { width: 150, marginRight: 12 },
  shortThumb: { width: 150, height: 250, borderRadius: 12, backgroundColor: "#333" },
  shortTitle: { color: "#fff", fontSize: 13, fontWeight: "500", marginTop: 8, lineHeight: 18 },
  loadingIndicator: { marginTop: 16 },
  errorText: { color: "#ff5555", fontSize: 13, paddingHorizontal: 14, paddingTop: 12 },
  emptyText: { color: "#aaa", textAlign: "center", marginTop: 20, marginBottom: 16 },

  card: { marginBottom: 24 },
  thumbContainer: { position: "relative" },
  thumbnail: { width: "100%", height: 220, backgroundColor: "#333" },
  durationBadge: { 
    position: "absolute", 
    bottom: 8, 
    right: 8, 
    backgroundColor: "rgba(0,0,0,0.8)", 
    borderRadius: 4, 
    paddingHorizontal: 6, 
    paddingVertical: 2 
  },
  durationText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  videoInfo: { flexDirection: "row", paddingHorizontal: 12, paddingTop: 12, gap: 12 },
  channelAvatar: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: "#3ea6ff", 
    alignItems: "center", 
    justifyContent: "center",
    overflow: "hidden",
  },
  channelAvatarImage: { width: "100%", height: "100%" },
  channelAvatarText: { color: "#fff", fontWeight: "bold" },
  videoMeta: { flex: 1 },
  videoTitle: { color: "#fff", fontSize: 16, fontWeight: "500", marginBottom: 4, lineHeight: 22 },
  videoSub: { color: "#aaa", fontSize: 12, lineHeight: 18 },
  moreBtn: { padding: 4 },
  moreBtnText: { color: "#fff", fontSize: 20 },

  bottomNav: { 
    flexDirection: "row", 
    backgroundColor: "#0f0f0f", 
    borderTopWidth: 0.5, 
    borderTopColor: "#333", 
    paddingVertical: 8,
    paddingBottom: 20
  },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  navIcon: { fontSize: 22, marginBottom: 4 },
  navLabel: { color: "#aaa", fontSize: 10 },
  navLabelActive: { color: "#fff" },
  plusBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center"
  },
  plusIcon: { color: "#fff", fontSize: 24, fontWeight: "300" }
  ,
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
});