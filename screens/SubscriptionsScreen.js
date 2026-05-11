import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { getHomeVideos } from "../services/youtubeApi";

export default function SubscriptionsScreen({ navigation }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeChannel, setActiveChannel] = useState("All");
  const topInset = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;

  useEffect(() => {
    let isMounted = true;

    const loadFeed = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        const items = await getHomeVideos({
          category: "All",
          regionCode: "IN",
          maxResults: 24,
        });
        if (isMounted) {
          setVideos(items);
        }
      } catch (error) {
        if (isMounted) {
          setVideos([]);
          setErrorMessage(error.message || "Unable to load subscriptions.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadFeed();
    return () => {
      isMounted = false;
    };
  }, []);

  const channels = useMemo(() => {
    const unique = [];
    const seen = new Set();
    for (const item of videos) {
      const key = `${item.channel}-${item.channelAvatar || ""}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({
          id: key,
          name: item.channel,
          avatar: item.channelAvatar,
        });
      }
      if (unique.length >= 12) break;
    }
    return [{ id: "all", name: "All" }, ...unique];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    if (activeChannel === "All") return videos;
    return videos.filter((item) => item.channel === activeChannel);
  }, [activeChannel, videos]);

  
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />

      <View style={[styles.header, { paddingTop: topInset }]}>
        <Text style={styles.headerTitle}>Subscriptions</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Search")}>
            <Icon name="search" color="#fff" size={22} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Library")}>
            <Icon name="person-circle-outline" color="#fff" size={22} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.channelRow}
      >
        {channels.map((channel) => {
          const isActive = activeChannel === channel.name;
          return (
            <TouchableOpacity
              key={channel.id}
              style={styles.channelCard}
              onPress={() => setActiveChannel(channel.name)}
            >
              <View style={[styles.channelAvatarWrap, isActive && styles.channelAvatarActive]}>
                {channel.avatar ? (
                  <Image source={{ uri: channel.avatar }} style={styles.channelAvatar} />
                ) : (
                  <Text style={styles.channelAvatarText}>{channel.name[0]}</Text>
                )}
              </View>
              <Text style={[styles.channelName, isActive && styles.channelNameActive]} numberOfLines={2}>
                {channel.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false}>
        {loading && <ActivityIndicator color="#3ea6ff" size="small" style={styles.loadingIndicator} />}
        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

        {!loading &&
          !errorMessage &&
          filteredVideos.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              onPress={() => navigation.navigate("Player", { video: item })}
            >
              <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
              <View style={styles.videoInfo}>
                <View style={styles.videoAvatar}>
                  {item.channelAvatar ? (
                    <Image source={{ uri: item.channelAvatar }} style={styles.videoAvatarImg} />
                  ) : (
                    <Text style={styles.videoAvatarText}>{item.channel[0]}</Text>
                  )}
                </View>
                <View style={styles.videoMeta}>
                  <Text style={styles.videoTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.videoSub}>{item.channel}</Text>
                  {!!item.channelSubs && item.channelSubs !== "0 subscribers" && (
                    <Text style={styles.videoSub}>{item.channelSubs}</Text>
                  )}
                  <Text style={styles.videoSub}>
                    {item.views} • {item.time}
                  </Text>
                </View>
                <TouchableOpacity>
                  <Icon name="ellipsis-vertical" color="#fff" size={16} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("Home")}>
          <Icon name="home-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="flash-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>Shorts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="add-outline" color="#aaa" size={20} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Icon name="albums" color="#fff" size={20} />
          <Text style={[styles.navLabel, styles.navLabelActive]}>Subscriptions</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("Library")}>
          <Icon name="person-outline" color="#aaa" size={20} />
          <Text style={styles.navLabel}>You</Text>
        </TouchableOpacity>
      </View>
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
    paddingVertical: 10,
  },
  headerTitle: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  headerIcons: { flexDirection: "row", alignItems: "center", gap: 16 },
  iconBtn: { padding: 2 },
  channelRow: { paddingHorizontal: 12, gap: 14, paddingBottom: 18, borderBottomWidth: 0.5, borderBottomColor: "#222" },
  channelCard: { width: 86, minHeight: 102, alignItems: "center" },
  channelAvatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2e2e2e",
  },
  channelAvatarActive: { borderColor: "#fff" },
  channelAvatar: { width: "100%", height: "100%", borderRadius: 26 },
  channelAvatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  channelName: { color: "#aaa", fontSize: 11, marginTop: 8, textAlign: "center", lineHeight: 15 },
  channelNameActive: { color: "#fff" },
  loadingIndicator: { marginTop: 16 },
  errorText: { color: "#ff5555", fontSize: 13, paddingHorizontal: 14, paddingTop: 12 },
  card: { marginBottom: 20 },
  thumbnail: { width: "100%", height: 210, backgroundColor: "#1a1a1a" },
  videoInfo: { flexDirection: "row", paddingHorizontal: 12, paddingTop: 10, gap: 10 },
  videoAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#3ea6ff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  videoAvatarImg: { width: "100%", height: "100%" },
  videoAvatarText: { color: "#fff", fontWeight: "700" },
  videoMeta: { flex: 1 },
  videoTitle: { color: "#fff", fontSize: 14, fontWeight: "500", marginBottom: 3 },
  videoSub: { color: "#aaa", fontSize: 12, marginBottom: 2 },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: "#0f0f0f",
    borderTopWidth: 0.5,
    borderTopColor: "#333",
    paddingVertical: 8,
    paddingBottom: 20,
  },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  navLabel: { color: "#aaa", fontSize: 10, marginTop: 2 },
  navLabelActive: { color: "#fff" },
});
