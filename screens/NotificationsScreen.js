import React from "react";
import {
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

const notifications = [
  {
    id: "n1",
    channel: "CodeWithRN",
    message: "uploaded: Build a YouTube Clone in React Native",
    time: "12 minutes ago",
    thumb: "https://img.youtube.com/vi/Ke90Tje7VS0/hqdefault.jpg",
  },
  {
    id: "n2",
    channel: "Science Simplified",
    message: "posted: 5 Space Discoveries You Missed",
    time: "1 hour ago",
    thumb: "https://img.youtube.com/vi/3fumBcKC6RE/hqdefault.jpg",
  },
  {
    id: "n3",
    channel: "Design Daily",
    message: "is live now: UI Audit and Design Fixes",
    time: "2 hours ago",
    thumb: "https://img.youtube.com/vi/fLexgOxsZu0/hqdefault.jpg",
  },
  {
    id: "n4",
    channel: "Tech QuickLearn",
    message: "uploaded: Internet in 7 Minutes",
    time: "Today",
    thumb: "https://img.youtube.com/vi/H14bBuluwB8/hqdefault.jpg",
  },
  {
    id: "n5",
    channel: "freeCodeCamp.org",
    message: "uploaded: JavaScript Full Beginner Course",
    time: "Today",
    thumb: "https://img.youtube.com/vi/PkZNo7MFNFg/hqdefault.jpg",
  },
  {
    id: "n6",
    channel: "Music Mixes",
    message: "new mix available for you",
    time: "Yesterday",
    thumb: "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  },
];

export default function NotificationsScreen({ navigation }) {
  const topInset = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />

      <View style={[styles.header, { paddingTop: topInset }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" color="#fff" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Search")}>
          <Icon name="search" color="#fff" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {notifications.map((item) => (
          <TouchableOpacity key={item.id} style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.channel[0]}</Text>
            </View>
            <View style={styles.meta}>
              <Text style={styles.message}>
                <Text style={styles.channel}>{item.channel}</Text> {item.message}
              </Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>
            <Image source={{ uri: item.thumb }} style={styles.thumbnail} />
          </TouchableOpacity>
        ))}
        <View style={styles.footerSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0f0f0f" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  iconBtn: { padding: 4 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#1d1d1d",
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#3ea6ff",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "700" },
  meta: { flex: 1 },
  message: { color: "#ddd", fontSize: 13, lineHeight: 18 },
  channel: { color: "#fff", fontWeight: "700" },
  time: { color: "#777", fontSize: 12, marginTop: 4 },
  thumbnail: { width: 96, height: 54, borderRadius: 6, backgroundColor: "#333" },
  footerSpace: { height: 20 },
});
