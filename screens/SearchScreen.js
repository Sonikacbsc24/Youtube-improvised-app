import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  SafeAreaView,
  StatusBar,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { searchYouTubeVideos } from "../services/youtubeApi";

const DURATION_OPTIONS = [
  { label: "Any Duration", value: "any" },
  { label: "Under 4 mins", value: "short" },
  { label: "4 - 20 mins", value: "medium" },
  { label: "20 - 45 mins", value: "long_20_45" },
  { label: "Over 45 mins", value: "long_45_plus" },
];

const COUNTRY_OPTIONS = [
  { label: "Any Country", value: "IN" },
  { label: "India", value: "IN" },
  { label: "United States", value: "US" },
  { label: "United Kingdom", value: "GB" },
  { label: "Canada", value: "CA" },
  { label: "Australia", value: "AU" },
];
const ORDER_OPTIONS = [
  { label: "Relevance", value: "relevance" },
  { label: "Upload Date", value: "date" },
  { label: "View Count", value: "viewCount" },
  { label: "Rating", value: "rating" },
];

// ─── Reusable Dropdown ────────────────────────────────────────────────────────
function Dropdown({ icon, options, selected, onSelect, isOpen, onToggle }) {
  const selectedLabel = typeof selected === "object" ? selected.label : selected;
  const isActive = selectedLabel !== "Any Duration" && selectedLabel !== "Any Country" && selectedLabel !== "Relevance";

  return (
    <View style={[styles.dropdownWrap, isOpen ? styles.dropdownOpen : styles.dropdownClosed]}>
      {/* Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        style={[styles.dropBtn, isActive && styles.dropBtnActive]}
        onPress={onToggle}
      >
        <Icon name={icon} color={isActive ? "#0f0f0f" : "#fff"} size={14} />
        <Text
          style={[styles.dropLabel, isActive && styles.dropLabelActive]}
          numberOfLines={1}
        >
          {selectedLabel}
        </Text>
        <Icon name={isOpen ? "chevron-up" : "chevron-down"} color={isActive ? "#0f0f0f" : "#888"} size={12} />
      </TouchableOpacity>

      {/* Menu */}
      {isOpen && (
        <View style={styles.dropMenu}>
          {options.map((opt, i) => {
            const optLabel = typeof opt === "object" ? opt.label : opt;
            const isSel = optLabel === selectedLabel;
            return (
              <TouchableOpacity
                key={i}
                style={[
                  styles.dropItem,
                  i < options.length - 1 && styles.dropItemBorder,
                  isSel && styles.dropItemSel,
                ]}
                onPress={() => onSelect(opt)}
              >
                <Text style={[styles.dropItemText, isSel && styles.dropItemTextSel]}>
                  {optLabel}
                </Text>
                {isSel && <Icon name="checkmark" color="#3ea6ff" size={16} />}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ─── Video Card ───────────────────────────────────────────────────────────────
function VideoCard({ item, onPress }) {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(item)} activeOpacity={0.85}>
      <View>
        <Image source={{ uri: item.thumbnail }} style={styles.cardThumb} />
        <View style={styles.durBadge}>
          <Text style={styles.durBadgeText}>{item.duration}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
          <View style={styles.cardAvatar}>{item.channelAvatar ? <Image source={{ uri: item.channelAvatar }} style={styles.cardAvatarImage} /> : <Text style={styles.cardAvatarText}>{item.channel[0]}</Text>}</View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.cardChannel}>{item.channel}</Text>
          <Text style={styles.cardViews}>{item.channelSubs || "0 subscribers"}</Text>
          <Text style={styles.cardViews}>{item.views} • {item.time}</Text>
        </View>
        <Icon name="ellipsis-vertical" color="#777" size={16} />
      </View>
    </TouchableOpacity>
  );
}

// ─── SearchScreen ─────────────────────────────────────────────────────────────
export default function SearchScreen({ navigation }) {
  const [query, setQuery]             = useState("");
  const [results, setResults]         = useState([]);
  const [searched, setSearched]       = useState(false);
  const [selDuration, setSelDuration] = useState(DURATION_OPTIONS[0]);
  const [selCountry, setSelCountry] = useState(COUNTRY_OPTIONS[0]);
  const [selOrder, setSelOrder] = useState(ORDER_OPTIONS[0]);
  const [openDrop, setOpenDrop]       = useState(null); // "duration" | "country" | null
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const inputRef = useRef(null);
  const topInset = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;

  const toggleDrop = (name) => setOpenDrop((p) => (p === name ? null : name));
  const closeAll   = () => setOpenDrop(null);

  const getPublishedAfter = () => {
    const now = new Date();
    if (selOrder.value === "date") {
      const oneMonthAgo = new Date(now.setDate(now.getDate() - 30));
      return oneMonthAgo.toISOString();
    }
    return undefined;
  };

  const handleSearch = async () => {
    closeAll();
    inputRef.current?.blur();
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      setErrorMessage("Please enter something to search.");
      setSearched(false);
      setResults([]);
      Alert.alert("Search required", "Please type a query before pressing Search.");
      return;
    }

    try {
      setErrorMessage("");
      setLoading(true);
      const items = await searchYouTubeVideos({
        query: cleanQuery,
        regionCode: selCountry.value,
        order: selOrder.value,
        publishedAfter: getPublishedAfter(),
        videoDuration: selDuration.value,
      });
      setResults(items);
    } catch (error) {
      setResults([]);
      setErrorMessage(error.message || "Something went wrong while fetching videos.");
    } finally {
      setLoading(false);
    }
    setSearched(true);
  };

  const hasFilters =
    selDuration.label !== "Any Duration" || selCountry.label !== "Any Country" || selOrder.label !== "Relevance";

  return (
    <TouchableWithoutFeedback onPress={closeAll}>
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />

        {/* ── Search bar ── */}
        <View style={[styles.topBar, { paddingTop: topInset }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.inputBox}>
            <Icon name="search" color="#888" size={16} style={styles.inputIcon} />
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Search YouTube"
              placeholderTextColor="#555"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => { setQuery(""); setResults([]); setSearched(false); }}>
                <Icon name="close" color="#666" size={18} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* ── Filter dropdowns ── */}
        <View style={styles.filterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            removeClippedSubviews={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterBarContent}
            keyboardShouldPersistTaps="handled"
          >
            <Dropdown
              icon="time-outline"
              options={DURATION_OPTIONS}
              selected={selDuration}
              onSelect={(opt) => { setSelDuration(opt); closeAll(); }}
              isOpen={openDrop === "duration"}
              onToggle={() => toggleDrop("duration")}
            />

            <Dropdown
              icon="earth-outline"
              options={COUNTRY_OPTIONS}
              selected={selCountry}
              onSelect={(opt) => { setSelCountry(opt); closeAll(); }}
              isOpen={openDrop === "country"}
              onToggle={() => toggleDrop("country")}
            />
            <Dropdown
              icon="funnel-outline"
              options={ORDER_OPTIONS}
              selected={selOrder}
              onSelect={(opt) => { setSelOrder(opt); closeAll(); }}
              isOpen={openDrop === "order"}
              onToggle={() => toggleDrop("order")}
            />

            {hasFilters && (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => { setSelDuration(DURATION_OPTIONS[0]); setSelCountry(COUNTRY_OPTIONS[0]); setSelOrder(ORDER_OPTIONS[0]); closeAll(); }}
              >
                <Text style={styles.clearBtnText}>Clear</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* ── Active filter pills ── */}
        {hasFilters && (
          <View style={styles.pillRow}>
            {selDuration.label !== "Any Duration" && (
              <View style={styles.pill}><Text style={styles.pillText}>{selDuration.label}</Text></View>
            )}
            {selCountry.label !== "Any Country" && (
              <View style={styles.pill}><Text style={styles.pillText}>{selCountry.label}</Text></View>
            )}
            {selOrder.label !== "Relevance" && (
              <View style={styles.pill}><Text style={styles.pillText}>{selOrder.label}</Text></View>
            )}
          </View>
        )}

        {/* ── Result count ── */}
        {searched && (
          <Text style={styles.resultCount}>
            {results.length > 0
              ? `${results.length} video${results.length !== 1 ? "s" : ""} found`
              : "No videos match your search and filters"}
          </Text>
        )}
        {loading && <ActivityIndicator color="#3ea6ff" size="small" style={styles.loadingIndicator} />}
        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

        {/* ── Video list ── */}
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <VideoCard item={item} onPress={(v) => navigation.navigate("Player", { video: v })} />
          )}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}>{searched ? "😕" : "🔎"}</Text>
              <Text style={styles.emptyTitle}>
                {searched ? "No results found" : "Search for videos"}
              </Text>
              <Text style={styles.emptySub}>
                {searched
                  ? "Try different keywords or change your filters."
                  : "Search by topic, country, and sort order."}
              </Text>
            </View>
          }
          contentContainerStyle={results.length === 0 ? styles.emptyFlex : styles.resultsContainer}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={closeAll}
        />
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f0f0f" },

  // Top bar
  topBar: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 10, paddingVertical: 10, gap: 8,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  inputBox: {
    flex: 1, flexDirection: "row", alignItems: "center",
    backgroundColor: "#1c1c1c", borderRadius: 24,
    paddingHorizontal: 14, height: 44,
    borderWidth: 0.5, borderColor: "#3a3a3a",
  },
  inputIcon: { fontSize: 14, marginRight: 8 },
  input: { flex: 1, color: "#fff", fontSize: 15, paddingVertical: 0 },
  clearX: { color: "#666", fontSize: 14, paddingLeft: 8 },
  searchBtn: {
    backgroundColor: "#3ea6ff", borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  searchBtnText: { color: "#0f0f0f", fontWeight: "bold", fontSize: 13 },

  // Filter bar
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12, paddingBottom: 10, paddingTop: 4,
    borderBottomWidth: 0.5, borderBottomColor: "#1e1e1e",
    zIndex: 999,
    overflow: "visible",
  },
  filterScroll: { flexGrow: 0, overflow: "visible" },
  filterBarContent: { alignItems: "center", gap: 10, paddingRight: 12 },
  dropdownWrap: { position: "relative", overflow: "visible" },
  dropdownOpen: { zIndex: 999 },
  dropdownClosed: { zIndex: 1 },

  // Dropdown button
  dropBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#1e1e1e", borderRadius: 22,
    paddingHorizontal: 13, paddingVertical: 9,
    borderWidth: 0.5, borderColor: "#3a3a3a",
    minWidth: 140,
  },
  dropBtnActive: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  dropLabel: { color: "#fff", fontSize: 13, maxWidth: 180, flexShrink: 1 },
  dropLabelActive: { color: "#0f0f0f" },

  // Dropdown menu
  dropMenu: {
    position: "absolute", top: 50, left: 0,
    minWidth: 210, backgroundColor: "#1e1e1e",
    borderRadius: 14, borderWidth: 0.5, borderColor: "#333",
    overflow: "hidden", elevation: 30,
    shadowColor: "#000", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6, shadowRadius: 10,
  },
  dropItem: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18, paddingVertical: 15,
  },
  dropItemBorder: { borderBottomWidth: 0.5, borderBottomColor: "#2a2a2a" },
  dropItemSel: { backgroundColor: "#252525" },
  dropItemText: { color: "#bbb", fontSize: 14 },
  dropItemTextSel: { color: "#fff", fontWeight: "bold" },

  // Clear button
  clearBtn: {
    backgroundColor: "#3a0000", borderRadius: 22,
    paddingHorizontal: 13, paddingVertical: 9,
    borderWidth: 0.5, borderColor: "#ff000055",
  },
  clearBtnText: { color: "#ff5555", fontSize: 13, fontWeight: "600" },

  // Pills
  pillRow: {
    flexDirection: "row", gap: 8,
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: "#111",
  },
  pill: {
    backgroundColor: "#0d2233", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 0.5, borderColor: "#3ea6ff55",
  },
  pillText: { color: "#3ea6ff", fontSize: 12 },

  // Result count
  resultCount: { color: "#777", fontSize: 13, paddingHorizontal: 14, paddingVertical: 8 },
  loadingIndicator: { marginTop: 14 },
  errorText: { color: "#ff5555", fontSize: 13, paddingHorizontal: 14, paddingBottom: 8 },

  // Card
  card: { marginBottom: 20 },
  cardThumb: { width: "100%", height: 210, backgroundColor: "#1a1a1a" },
  durBadge: {
    position: "absolute", bottom: 8, right: 8,
    backgroundColor: "rgba(0,0,0,0.88)", borderRadius: 5,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  durBadgeText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  cardBody: { flexDirection: "row", paddingHorizontal: 12, paddingTop: 10, gap: 10 },
  cardAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#3ea6ff", alignItems: "center", justifyContent: "center",
    overflow: "hidden",
  },
  cardAvatarImage: { width: "100%", height: "100%" },
  cardAvatarText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  cardInfo: { flex: 1 },
  cardTitle: { color: "#fff", fontSize: 14, fontWeight: "500", marginBottom: 3 },
  cardChannel: { color: "#aaa", fontSize: 12, marginBottom: 5 },
  cardViews: { color: "#666", fontSize: 11 },

  // Empty
  emptyFlex: { flex: 1 },
  resultsContainer: { paddingBottom: 30 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
  emptyEmoji: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  emptySub: { color: "#666", fontSize: 14, textAlign: "center", paddingHorizontal: 40, lineHeight: 22 },
});