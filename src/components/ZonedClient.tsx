'use client';

import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import {
  Home,
  Search,
  MessageCircle,
  Bell,
  User,
  Check,
  CheckCircle2,
  Trash2,
  Image as ImageIcon,
  Video,
  Clock,
  Send,
  Lock,
  MessageSquare,
  Plus,
  GitBranch,
  UserPlus,
  Settings,
  Calendar,
  MapPin,
  LogOut,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Pencil,
  CornerDownRight,
  Smile,
  Moon,
  Sun,
  Heart,
  Camera,
  Download,
  Copy,
  KeyRound,
  UserMinus,
  EyeOff,
  Shield,
  Sliders,
  Database,
  Pin,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export interface AccountSummary {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  avatar_url?: string | null;
}

export interface SearchCandidate extends AccountSummary {
  mutualFriendsCount: number;
  mutualFriendNames: string[];
  connectionStatus: 'none' | 'outgoing' | 'incoming';
}

export interface ZoneItem {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
  parent_zone_id: string | null;
  is_shared?: boolean;
  allow_member_invites?: boolean;
  isOwner?: boolean;
  isMuted?: boolean;
  unreadCount?: number;
  created_at: number;
  memberIds: string[];
}

export interface MutualUser {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  connected_at: number;
  zoneIds: string[];
}

export interface FollowRequestUser {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  requested_at: number;
}

export interface PostReaction {
  emoji: string;
  user_id: string;
  display_name: string;
  username: string;
}

export interface PostComment {
  id: string;
  author_id: string;
  parent_comment_id?: string | null;
  content: string;
  image_url?: string | null;
  video_url?: string | null;
  gif_url?: string | null;
  created_at: number;
  author_username: string;
  author_display_name: string;
  author_avatar_color: string;
  reactions?: PostReaction[];
}

export interface FeedPost {
  id: string;
  author_id: string;
  content: string;
  image_url: string | null;
  video_url?: string | null;
  expires_at?: number | null;
  is_all_zones?: number | boolean;
  is_pinned?: boolean;
  created_at: number;
  author_username: string;
  author_display_name: string;
  author_avatar_color: string;
  isOwnPost: boolean;
  authorTargetZones: Array<{ id: string; name: string; color: string }>;
  viewerZoneIds: string[];
  viewerZoneBadges: Array<{ id: string; name: string; color: string }>;
  reactions: PostReaction[];
  comments: PostComment[];
}

export interface ChatMessageItem {
  id: string;
  thread_id: string;
  sender_id: string;
  content: string;
  created_at: number;
  sender_username: string;
  sender_display_name: string;
  sender_avatar_color: string;
  image_url?: string | null;
  video_url?: string | null;
  gif_url?: string | null;
  reactions?: PostReaction[];
}

export interface ChatThreadItem {
  id: string;
  name: string;
  handle: string;
  isGroup: boolean;
  avatarColor: string;
  lastReadAt?: number;
  participants: Array<{
    id: string;
    username: string;
    display_name: string;
    avatar_color: string;
  }>;
  messages: ChatMessageItem[];
}

export interface ZoneEventItem {
  id: string;
  creator_id: string;
  title: string;
  event_date: string;
  location: string;
  description?: string;
  created_at: number;
  creator_username: string;
  creator_display_name: string;
  creator_avatar_color: string;
  isOwnEvent: boolean;
  viewerZoneIds: string[];
  viewerZoneBadges: Array<{ id: string; name: string; color: string }>;
  rsvps: Array<{
    user_id: string;
    username: string;
    display_name: string;
    avatar_color?: string;
  }>;
}

export interface BookmarkItem {
  item_type: 'post' | 'event';
  item_id: string;
  created_at: number;
}

export interface ZonedState {
  currentUser: {
    id: string;
    username: string;
    display_name: string;
    email?: string | null;
    bio: string;
    avatar_color: string;
    avatar_url?: string | null;
    is_discoverable?: number;
    auto_join_shared_zones?: number;
    last_seen_post_at: number;
    created_at: number;
  } | null;
  allAccounts: AccountSummary[];
  zones?: ZoneItem[];
  mutuals?: MutualUser[];
  incomingRequests?: FollowRequestUser[];
  outgoingRequests?: FollowRequestUser[];
  otherUsers?: SearchCandidate[];
  posts?: FeedPost[];
  events?: ZoneEventItem[];
  rejectedEvents?: ZoneEventItem[];
  chatThreads?: ChatThreadItem[];
  bookmarks?: BookmarkItem[];
  mutedUserIds?: string[];
  mutedUsers?: AccountSummary[];
  mutedZoneIds?: string[];
  stats?: {
    visiblePostsCount: number;
    hiddenByZoneOrMutualCount: number;
    totalPostsInSystem: number;
  };
}

const PRESET_COLOR_MAP: Record<string, string> = {
  amber: '#EA580C',
  emerald: '#059669',
  sky: '#0284C7',
  rose: '#E11D48',
  stone: '#52525B',
};

const QUICK_COLOR_SWATCHES = [
  '#EA580C',
  '#059669',
  '#0284C7',
  '#E11D48',
  '#8B5CF6',
  '#D97706',
  '#0D9488',
  '#EC4899',
];

function makeAnimatedGifDataUrl(emoji: string, label: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150" width="260" height="150">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="260" height="150" rx="18" fill="url(#bg)" />
    <circle cx="215" cy="30" r="28" fill="rgba(255,255,255,0.16)">
      <animate attributeName="r" values="22;34;22" dur="1.8s" repeatCount="indefinite" />
    </circle>
    <circle cx="45" cy="120" r="36" fill="rgba(0,0,0,0.14)">
      <animate attributeName="r" values="38;26;38" dur="2.1s" repeatCount="indefinite" />
    </circle>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,4; 0,-7; 0,4" dur="1.15s" repeatCount="indefinite" />
      <text x="130" y="78" text-anchor="middle" font-size="44">${emoji}</text>
    </g>
    <rect x="14" y="12" width="34" height="18" rx="6" fill="rgba(9,9,11,0.55)" />
    <text x="31" y="25" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="800" font-size="10">GIF</text>
    <text x="130" y="128" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="800" font-size="15" letter-spacing="0.04em">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PRESET_GIFS = [
  {
    id: 'gif_party',
    label: 'LET’S GO!',
    emoji: '🎉',
    url: makeAnimatedGifDataUrl('🎉', 'LET’S GO!', '#EA580C', '#F59E0B'),
  },
  {
    id: 'gif_laugh',
    label: 'SO GOOD 😂',
    emoji: '😂',
    url: makeAnimatedGifDataUrl('😂', 'SO GOOD', '#0284C7', '#38BDF8'),
  },
  {
    id: 'gif_fire',
    label: 'PURE FIRE 🔥',
    emoji: '🔥',
    url: makeAnimatedGifDataUrl('🔥', 'PURE FIRE', '#E11D48', '#FB7185'),
  },
  {
    id: 'gif_love',
    label: 'LOVE THIS ❤️',
    emoji: '❤️',
    url: makeAnimatedGifDataUrl('❤️', 'LOVE THIS', '#BE123C', '#F43F5E'),
  },
  {
    id: 'gif_coffee',
    label: 'COFFEE TIME ☕',
    emoji: '☕',
    url: makeAnimatedGifDataUrl('☕', 'COFFEE TIME', '#78350F', '#D97706'),
  },
  {
    id: 'gif_cheers',
    label: 'COUNT ME IN 🙌',
    emoji: '🙌',
    url: makeAnimatedGifDataUrl('🙌', 'COUNT ME IN', '#059669', '#34D399'),
  },
];

const CHAT_REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '🔥', '👍', '🎉', '🙏'];

function getZonePalette(color: string) {
  const rawHex = PRESET_COLOR_MAP[color] || (color.startsWith('#') ? color : '#EA580C');
  const clean = rawHex.replace('#', '');
  const fullHex =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(fullHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const dr = Math.max(0, Math.floor(r * 0.84));
  const dg = Math.max(0, Math.floor(g * 0.84));
  const db = Math.max(0, Math.floor(b * 0.84));
  const hoverHex = `#${((1 << 24) + (dr << 16) + (dg << 8) + db).toString(16).slice(1)}`;

  return {
    hex: `#${fullHex}`,
    hover: hoverHex,
    soft: `rgba(${r}, ${g}, ${b}, 0.14)`,
    border: `rgba(${r}, ${g}, ${b}, 0.42)`,
  };
}

function getInitials(name: string) {
  return name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatTimeAgo(ts: number) {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function formatExpiresIn(expiresAt?: number | null) {
  if (!expiresAt) return null;
  const diffMs = expiresAt - Date.now();
  if (diffMs <= 0) return 'Expired';
  const diffMin = Math.ceil(diffMs / 60000);
  if (diffMin < 60) return `${diffMin}m left`;
  const diffHr = Math.ceil(diffMin / 60);
  if (diffHr <= 48) return `${diffHr}h left`;
  const diffDays = Math.ceil(diffHr / 24);
  return `${diffDays}d left`;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function parseEventTimestamp(dateStr: string): number {
  if (!dateStr) return Number.MAX_SAFE_INTEGER;
  const now = Date.now();
  const nowDate = new Date(now);
  const direct = Date.parse(dateStr.replace('·', ' '));
  if (!Number.isNaN(direct) && /\d{4}/.test(dateStr)) {
    return direct >= now ? direct - now : Number.MAX_SAFE_INTEGER / 2 + (now - direct);
  }

  const lower = dateStr.toLowerCase();
  let month = -1;
  let day = 1;

  for (const [mName, mIdx] of Object.entries(MONTH_MAP)) {
    const regex = new RegExp(`\\b${mName}[a-z]*\\s+(\\d{1,2})\\b`, 'i');
    const m = lower.match(regex);
    if (m) {
      month = mIdx;
      day = parseInt(m[1], 10);
      break;
    }
    const regexRev = new RegExp(`\\b(\\d{1,2})\\s+${mName}[a-z]*\\b`, 'i');
    const mRev = lower.match(regexRev);
    if (mRev) {
      month = mIdx;
      day = parseInt(mRev[1], 10);
      break;
    }
  }

  let hours = 12;
  let minutes = 0;
  const timeMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const min = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const mer = timeMatch[3].toLowerCase();
    if (mer === 'pm' && h < 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
    hours = h;
    minutes = min;
  } else {
    const time24 = lower.match(/\b(\d{1,2}):(\d{2})\b/);
    if (time24) {
      hours = parseInt(time24[1], 10);
      minutes = parseInt(time24[2], 10);
    }
  }

  if (month !== -1) {
    let year = nowDate.getFullYear();
    let candidate = new Date(year, month, day, hours, minutes).getTime();
    if (candidate < now - 1000 * 60 * 60 * 12) {
      candidate = new Date(year + 1, month, day, hours, minutes).getTime();
    }
    return Math.max(0, candidate - now);
  }

  if (!Number.isNaN(direct)) {
    return Math.max(0, direct - now);
  }

  return Number.MAX_SAFE_INTEGER;
}

export default function ZonedClient({ initialState }: { initialState: ZonedState }) {
  const [state, setState] = useState<ZonedState>(initialState);
  const [activePage, setActivePage] = useState<
    'home' | 'search' | 'chat' | 'notifications' | 'bookmarks' | 'profile' | 'settings'
  >('home');
  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string>('all');
  const [isZoneOrbOpen, setIsZoneOrbOpen] = useState(false);
  const [isLogoMenuOpen, setIsLogoMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('zoned_theme');
      if (saved === 'dark' || saved === 'light') {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('zoned_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [notifSettings, setNotifSettings] = useState<{
    connectionRequests: boolean;
    commentsAndReplies: boolean;
    reactions: boolean;
    zoneEvents: boolean;
  }>({
    connectionRequests: true,
    commentsAndReplies: true,
    reactions: true,
    zoneEvents: true,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('zoned_notif_settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setNotifSettings((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleNotifSetting = (key: keyof typeof notifSettings) => {
    setNotifSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem('zoned_notif_settings', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  type SettingsSection =
    | 'appearance'
    | 'notifications'
    | 'privacy'
    | 'feed'
    | 'account'
    | 'session';
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(null);
  const [settingsStatusMsg, setSettingsStatusMsg] = useState<string | null>(null);
  const [searchTab, setSearchTab] = useState<'people' | 'posts' | 'events' | 'messages'>('people');
  const [emailInput, setEmailInput] = useState<string>(initialState.currentUser?.email || '');
  const [emailStatusMsg, setEmailStatusMsg] = useState<string | null>(null);
  const [emailErrMsg, setEmailErrMsg] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [userPrefs, setUserPrefs] = useState<{
    compactFeed: boolean;
    reduceMotion: boolean;
    quietMode: boolean;
    showActivityStatus: boolean;
    autoJoinSharedZones: boolean;
    defaultPostDuration: 'forever' | '24' | '168';
    showZoneBadges: boolean;
    autoPlayVideos: boolean;
  }>({
    compactFeed: false,
    reduceMotion: false,
    quietMode: false,
    showActivityStatus: true,
    autoJoinSharedZones: true,
    defaultPostDuration: 'forever',
    showZoneBadges: true,
    autoPlayVideos: true,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('zoned_user_prefs');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setUserPrefs((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const updateUserPref = <K extends keyof typeof userPrefs>(
    key: K,
    value: (typeof userPrefs)[K]
  ) => {
    if (key === 'defaultPostDuration') {
      setPostDurationOption(String(value));
    }
    setUserPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem('zoned_user_prefs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const mainStreamRef = useRef<HTMLElement | null>(null);
  const navHistoryRef = useRef<
    Array<{
      page: typeof activePage;
      settingsSection: SettingsSection | null;
      zoneFilter: string;
      profileUserId: string | null;
    }>
  >([{ page: 'home', settingsSection: null, zoneFilter: 'all', profileUserId: null }]);
  const navIndexRef = useRef(0);
  const isHistoryNavRef = useRef<'back' | 'forward' | null>(null);
  const [viewingProfileUserId, setViewingProfileUserId] = useState<string | null>(null);

  useEffect(() => {
    const dir = isHistoryNavRef.current;
    if (dir) {
      isHistoryNavRef.current = null;
      if (!userPrefs.reduceMotion && mainStreamRef.current?.animate) {
        mainStreamRef.current.animate(
          [
            { opacity: 0.65, transform: `translateX(${dir === 'back' ? '-14px' : '14px'})` },
            { opacity: 1, transform: 'translateX(0)' },
          ],
          { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
      return;
    }

    const cur = navHistoryRef.current[navIndexRef.current];
    if (
      !cur ||
      cur.page !== activePage ||
      cur.settingsSection !== settingsSection ||
      cur.zoneFilter !== selectedZoneFilter ||
      cur.profileUserId !== viewingProfileUserId
    ) {
      navHistoryRef.current = navHistoryRef.current.slice(0, navIndexRef.current + 1);
      navHistoryRef.current.push({
        page: activePage,
        settingsSection,
        zoneFilter: selectedZoneFilter,
        profileUserId: viewingProfileUserId,
      });
      navIndexRef.current = navHistoryRef.current.length - 1;
      try {
        window.history.pushState({ zonedNavIndex: navIndexRef.current }, '');
      } catch {
        // ignore history errors
      }
    }
  }, [activePage, settingsSection, selectedZoneFilter, viewingProfileUserId, userPrefs.reduceMotion]);

  useEffect(() => {
    try {
      window.history.replaceState({ zonedNavIndex: 0 }, '');
    } catch {
      // ignore
    }

    const stepHistory = (delta: -1 | 1) => {
      const targetIdx = navIndexRef.current + delta;
      if (targetIdx < 0 || targetIdx >= navHistoryRef.current.length) return;
      navIndexRef.current = targetIdx;
      const target = navHistoryRef.current[targetIdx];
      isHistoryNavRef.current = delta < 0 ? 'back' : 'forward';
      setActivePage(target.page);
      setSettingsSection(target.settingsSection);
      setSelectedZoneFilter(target.zoneFilter);
      setViewingProfileUserId(target.profileUserId ?? null);
    };

    const onMouseDownOrAux = (e: MouseEvent) => {
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 3) {
        e.preventDefault();
        e.stopPropagation();
        stepHistory(-1);
      } else if (e.button === 4) {
        e.preventDefault();
        e.stopPropagation();
        stepHistory(1);
      }
    };

    const onPopState = (e: PopStateEvent) => {
      const idx = e.state && typeof e.state.zonedNavIndex === 'number' ? e.state.zonedNavIndex : null;
      if (idx === null || idx < 0 || idx >= navHistoryRef.current.length) return;
      const dir = idx < navIndexRef.current ? 'back' : 'forward';
      navIndexRef.current = idx;
      const target = navHistoryRef.current[idx];
      isHistoryNavRef.current = dir;
      setActivePage(target.page);
      setSettingsSection(target.settingsSection);
      setSelectedZoneFilter(target.zoneFilter);
      setViewingProfileUserId(target.profileUserId ?? null);
    };

    window.addEventListener('mousedown', onMouseDownOrAux, true);
    window.addEventListener('auxclick', onMouseDownOrAux, true);
    window.addEventListener('mouseup', onMouseUp, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('mousedown', onMouseDownOrAux, true);
      window.removeEventListener('auxclick', onMouseDownOrAux, true);
      window.removeEventListener('mouseup', onMouseUp, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showProfileMutuals, setShowProfileMutuals] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(initialState.currentUser?.display_name || '');
  const [editBio, setEditBio] = useState(initialState.currentUser?.bio || '');
  const [editAvatarColor, setEditAvatarColor] = useState(initialState.currentUser?.avatar_color || '#D95D39');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(initialState.currentUser?.avatar_url || null);
  const [profileSaveMsg, setProfileSaveMsg] = useState<string | null>(null);

  // Security / Change Password state
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordChangeMsg, setPasswordChangeMsg] = useState<string | null>(null);
  const [passwordChangeErr, setPasswordChangeErr] = useState<string | null>(null);

  // Post editing state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostText, setEditPostText] = useState('');

  // Invite link & QR state
  const [inviteCopied, setInviteCopied] = useState(false);
  const [pendingInviteUsername, setPendingInviteUsername] = useState<string | null>(null);

  // Unread chat tracking per thread (persisted in localStorage)
  const [chatReadAtByThread, setChatReadAtByThread] = useState<Record<string, number>>({});

  useEffect(() => {
    const uid = state.currentUser?.id;
    if (!uid) return;
    try {
      const raw = window.localStorage.getItem(`zoned_chat_read_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setChatReadAtByThread(parsed);
      }
    } catch {
      // ignore
    }
  }, [state.currentUser?.id]);

  // Capture ?invite=username from URL
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const inv = params.get('invite');
      if (inv) setPendingInviteUsername(inv.trim().toLowerCase().replace(/^@/, ''));
    } catch {
      // ignore
    }
  }, []);

  // Live background polling for new messages, posts, and notifications
  useEffect(() => {
    if (!state.currentUser?.id) return;
    const id = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/state', { cache: 'no-store' });
        if (res.ok) {
          const fresh = (await res.json()) as ZonedState;
          if (fresh && fresh.currentUser) {
            setState(fresh);
          }
        }
      } catch {
        // ignore transient network errors
      }
    }, 4500);
    return () => window.clearInterval(id);
  }, [state.currentUser?.id]);

  const markThreadAsRead = (threadId: string, latestAt: number) => {
    const uid = state.currentUser?.id;
    if (!uid || !threadId) return;
    setChatReadAtByThread((prev) => {
      const next = { ...prev, [threadId]: Math.max(prev[threadId] || 0, latestAt, Date.now()) };
      try {
        window.localStorage.setItem(`zoned_chat_read_${uid}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    void fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_thread_read', threadId }),
    }).catch(() => {});
  };
  const [bookmarkFilter, setBookmarkFilter] = useState<'all' | 'posts' | 'events'>('all');

  // Lightbox & Group Chat management & Events Upcoming/Past state
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [eventsTab, setEventsTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showGroupManage, setShowGroupManage] = useState(false);
  const [groupRenameInput, setGroupRenameInput] = useState('');

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxUrl]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Composer state (with localStorage draft auto-save)
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [postText, setPostText] = useState(() => {
    try {
      const uid = initialState.currentUser?.id;
      if (!uid || typeof window === 'undefined') return '';
      const raw = window.localStorage.getItem(`zoned_composer_draft_${uid}`);
      if (raw) return JSON.parse(raw).text || '';
    } catch {
      // ignore
    }
    return '';
  });
  const [postImage, setPostImage] = useState<string | null>(null);
  const [postVideo, setPostVideo] = useState<string | null>(null);
  const [postDurationOption, setPostDurationOption] = useState<string>(() => {
    try {
      if (typeof window === 'undefined') return 'forever';
      const raw = window.localStorage.getItem('zoned_user_prefs');
      if (raw) return JSON.parse(raw).defaultPostDuration || 'forever';
    } catch {
      // ignore
    }
    return 'forever';
  });
  const [customDurationHours, setCustomDurationHours] = useState<string>('48');
  const [selectedPostZones, setSelectedPostZones] = useState<string[]>(() => {
    try {
      const uid = initialState.currentUser?.id;
      if (!uid || typeof window === 'undefined') return [];
      const raw = window.localStorage.getItem(`zoned_composer_draft_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.zoneIds)) return parsed.zoneIds;
      }
    } catch {
      // ignore
    }
    return [];
  });
  useEffect(() => {
    const uid = state.currentUser?.id;
    if (!uid) return;
    try {
      if (!postText && selectedPostZones.length === 0) {
        window.localStorage.removeItem(`zoned_composer_draft_${uid}`);
      } else {
        window.localStorage.setItem(
          `zoned_composer_draft_${uid}`,
          JSON.stringify({ text: postText, zoneIds: selectedPostZones })
        );
      }
    } catch {
      // ignore
    }
  }, [postText, selectedPostZones, state.currentUser?.id]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Custom / Branched Zone Creation state
  const [showZoneBuilder, setShowZoneBuilder] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneParentId, setNewZoneParentId] = useState<string>('');
  const [newZoneColor, setNewZoneColor] = useState('#EA580C');
  const [newZoneIsShared, setNewZoneIsShared] = useState(false);
  const [newZoneMembers, setNewZoneMembers] = useState<string[]>([]);
  const [expandedZoneId, setExpandedZoneId] = useState<string | null>(null);
  const [customizingZoneId, setCustomizingZoneId] = useState<string | null>(null);
  const [customizeZoneName, setCustomizeZoneName] = useState('');
  const [customizeZoneColor, setCustomizeZoneColor] = useState('#EA580C');
  const [pendingDeletedZone, setPendingDeletedZone] = useState<{
    zone: ZoneItem;
    index: number;
    childZoneIds: string[];
    wasSelectedFilter: boolean;
    key: number;
  } | null>(null);
  const deleteZoneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isEventsMenuFolded, setIsEventsMenuFolded] = useState(false);
  const [showRejectedEvents, setShowRejectedEvents] = useState(false);
  const [isZonesMenuFolded, setIsZonesMenuFolded] = useState(false);

  // Planned Zone Events state
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [expandedEventIds, setExpandedEventIds] = useState<Record<string, boolean>>({});
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editEventTitle, setEditEventTitle] = useState('');
  const [editEventDate, setEditEventDate] = useState('');
  const [editEventLocation, setEditEventLocation] = useState('');
  const [editEventDescription, setEditEventDescription] = useState('');
  const [editEventZones, setEditEventZones] = useState<string[]>([]);
  const [pendingDeletedEvent, setPendingDeletedEvent] = useState<{
    event: ZoneEventItem;
    index: number;
    key: number;
  } | null>(null);
  const deleteEventTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedEventZones, setSelectedEventZones] = useState<string[]>(() => {
    const firstZone = initialState.zones?.[0]?.id;
    return firstZone ? [firstZone] : [];
  });

  // Post delete confirmation modal state
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Comments input map & rich media / replies / reactions state
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [commentImages, setCommentImages] = useState<Record<string, string | null>>({});
  const [commentVideos, setCommentVideos] = useState<Record<string, string | null>>({});
  const [commentGifs, setCommentGifs] = useState<Record<string, string | null>>({});
  const [openGifPickerPostId, setOpenGifPickerPostId] = useState<string | null>(null);
  const [replyingToCommentByPost, setReplyingToCommentByPost] = useState<
    Record<string, { id: string; username: string; displayName: string } | null>
  >({});
  const [openEmojiPickerCommentId, setOpenEmojiPickerCommentId] = useState<string | null>(null);
  const [openCommentsMap, setOpenCommentsMap] = useState<Record<string, boolean>>({});
  const [openEmojiPickerPostId, setOpenEmojiPickerPostId] = useState<string | null>(null);

  // Chat state
  const [selectedThreadId, setSelectedThreadId] = useState<string>(() => {
    return initialState.chatThreads?.[0]?.id || '';
  });
  const [chatInput, setChatInput] = useState('');
  const [chatAttachment, setChatAttachment] = useState<
    { kind: 'image' | 'video' | 'gif'; url: string } | null
  >(null);
  const [chatGifPickerOpen, setChatGifPickerOpen] = useState(false);
  const [openEmojiPickerMessageId, setOpenEmojiPickerMessageId] = useState<string | null>(null);
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([]);

  // Auth login/register state when logged out
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  const flipPositionsRef = useRef<Map<string, number>>(new Map());

  const captureFlipPositions = () => {
    if (typeof document === 'undefined') return;
    const map = new Map<string, number>();
    document.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((el) => {
      const id = el.getAttribute('data-flip-id');
      if (id) {
        map.set(id, el.getBoundingClientRect().top);
      }
    });
    flipPositionsRef.current = map;
  };

  useLayoutEffect(() => {
    const prevMap = flipPositionsRef.current;
    if (!prevMap || prevMap.size === 0) return;
    flipPositionsRef.current = new Map();

    document.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((el) => {
      const id = el.getAttribute('data-flip-id');
      if (!id || !prevMap.has(id)) return;
      const oldTop = prevMap.get(id)!;
      const newTop = el.getBoundingClientRect().top;
      const deltaY = oldTop - newTop;
      if (Math.abs(deltaY) > 2 && Math.abs(deltaY) < 900) {
        el.animate(
          [
            { transform: `translateY(${deltaY}px)` },
            { transform: 'translateY(0)' },
          ],
          {
            duration: 240,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }
        );
      }
    });
  }, [state, selectedZoneFilter]);

  const syncNewUserState = (newState: ZonedState) => {
    setState(newState);
    setSelectedZoneFilter('all');
    setViewingProfileUserId(null);
    setIsEditingProfile(false);
    setShowProfileMutuals(false);
    setSettingsSection(null);
    setShowGroupManage(false);
    setLightboxUrl(null);
    setEditingPostId(null);
    setEditingEventId(null);
    setErrorBanner(null);

    let nextText = '';
    let nextZones: string[] = [];
    const uid = newState.currentUser?.id;
    if (uid) {
      try {
        const raw = window.localStorage.getItem(`zoned_composer_draft_${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          nextText = parsed.text || '';
          if (Array.isArray(parsed.zoneIds)) nextZones = parsed.zoneIds;
        }
      } catch {
        // ignore
      }
    }
    setPostText(nextText);
    setSelectedPostZones(nextZones);

    if (newState.chatThreads && newState.chatThreads.length > 0) {
      setSelectedThreadId(newState.chatThreads[0].id);
    } else {
      setSelectedThreadId('');
    }
  };

  const handleLogout = async () => {
    setShowSettingsMenu(false);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: authMode,
        username: authUsername,
        displayName: authDisplayName,
        email: authEmail,
        password: authPassword,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      syncNewUserState(data);
      setAuthUsername('');
      setAuthDisplayName('');
      setAuthEmail('');
      setAuthPassword('');
    } else {
      setErrorBanner(data.error || 'Authentication failed');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPostImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPostVideo(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleComposerZone = (zoneId: string) => {
    setSelectedPostZones((prev) =>
      prev.includes(zoneId) ? prev.filter((id) => id !== zoneId) : [...prev, zoneId]
    );
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() && !postImage && !postVideo) return;
    const validSelected = selectedPostZones.filter((id) => zones.some((z) => z.id === id));
    if (zones.length > 0 && validSelected.length === 0) {
      setErrorBanner('Select at least one Zone before posting.');
      return;
    }
    const isAllSelected =
      zones.length === 0 ||
      zones.every((z) => validSelected.includes(z.id));
    const effectiveZoneIds = validSelected;

    const durationHours =
      postDurationOption === 'forever'
        ? null
        : postDurationOption === 'custom'
        ? Math.max(1, Number(customDurationHours) || 24)
        : Number(postDurationOption);

    setIsSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_post',
          content: postText,
          imageUrl: postImage,
          videoUrl: postVideo,
          durationHours,
          allZones: isAllSelected,
          zoneIds: effectiveZoneIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        captureFlipPositions();
        setState(data);
        setPostText('');
        setPostImage(null);
        setPostVideo(null);
        setSelectedPostZones([]);
        setIsComposerOpen(false);
      } else {
        setErrorBanner(data.error || 'Could not publish post');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setConfirmDeletePostId(null);
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_post', postId }),
    });
    if (res.ok) {
      const next = await res.json();
      captureFlipPositions();
      setState(next);
    }
  };

  const handleUpdatePost = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_post', postId, content: editPostText }),
    });
    if (res.ok) {
      setState(await res.json());
      setEditingPostId(null);
      setEditPostText('');
    }
  };

  const handleRemoveMutual = async (targetUserId: string) => {
    const res = await fetch('/api/follows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove_mutual', targetUserId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeMsg(null);
    setPasswordChangeErr(null);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'change_password',
        currentPassword: currentPasswordInput,
        newPassword: newPasswordInput,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setPasswordChangeMsg('Password updated successfully.');
    } else {
      setPasswordChangeErr(data.error || 'Could not update password');
    }
  };

  const handleDownloadEventIcs = (ev: ZoneEventItem) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const now = new Date();
    const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
    const parsed = Date.parse(ev.event_date);
    const start = Number.isNaN(parsed) ? new Date(Date.now() + 86400000) : new Date(parsed);
    const end = new Date(start.getTime() + 2 * 3600000);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
    const esc = (str: string) => (str || '').replace(/[\r\n]+/g, '\\n').replace(/([,;])/g, '\\$1');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zoned//Zone Events//EN',
      'BEGIN:VEVENT',
      `UID:${ev.id}@zoned.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${esc(ev.title)}`,
      ev.location ? `LOCATION:${esc(ev.location)}` : '',
      ev.description ? `DESCRIPTION:${esc(ev.description)}` : '',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .filter(Boolean)
      .join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleToggleReaction = async (postId: string, emoji: string) => {
    setOpenEmojiPickerPostId(null);
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_reaction', postId, emoji }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleCommentImageUpload = (postId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCommentImages((prev) => ({ ...prev, [postId]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCommentVideoUpload = (postId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCommentVideos((prev) => ({ ...prev, [postId]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddComment = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    const imageUrl = commentImages[postId] || null;
    const videoUrl = commentVideos[postId] || null;
    const gifUrl = commentGifs[postId] || null;
    const parentCommentId = replyingToCommentByPost[postId]?.id || null;

    if (!text && !imageUrl && !videoUrl && !gifUrl) return;

    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_comment',
        postId,
        content: text,
        parentCommentId,
        imageUrl,
        videoUrl,
        gifUrl,
      }),
    });
    if (res.ok) {
      setState(await res.json());
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setCommentImages((prev) => ({ ...prev, [postId]: null }));
      setCommentVideos((prev) => ({ ...prev, [postId]: null }));
      setCommentGifs((prev) => ({ ...prev, [postId]: null }));
      setReplyingToCommentByPost((prev) => ({ ...prev, [postId]: null }));
      setOpenGifPickerPostId(null);
    }
  };

  const handleToggleCommentReaction = async (commentId: string, emoji: string) => {
    setOpenEmojiPickerCommentId(null);
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_comment_reaction', commentId, emoji }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleMarkCaughtUp = async () => {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_caught_up' }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleFollowUser = async (targetUserId?: string, username?: string) => {
    setErrorBanner(null);
    const res = await fetch('/api/follows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'follow',
        targetUserId,
        username,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
    } else {
      setErrorBanner(data.error || 'Could not connect with user');
    }
  };

  const handleDeclineRequest = async (followerUserId: string) => {
    const res = await fetch('/api/follows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decline_request', followerUserId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleToggleZoneMember = async (zoneId: string, memberUserId: string) => {
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_member', zoneId, memberUserId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleCreateCustomZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;
    setErrorBanner(null);

    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_zone',
        name: newZoneName.trim(),
        color: newZoneColor,
        parentZoneId: newZoneParentId || null,
        isShared: newZoneIsShared,
        memberIds: newZoneIsShared ? newZoneMembers : [],
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
      setNewZoneName('');
      setNewZoneParentId('');
      setNewZoneIsShared(false);
      setNewZoneMembers([]);
      setShowZoneBuilder(false);
    } else {
      setErrorBanner(data.error || 'Could not create zone');
    }
  };

  const handleLeaveSharedZone = async (zoneId: string) => {
    setErrorBanner(null);
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'leave_shared_zone',
        zoneId,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
      if (selectedZoneFilter === zoneId) {
        setSelectedZoneFilter('all');
      }
    } else {
      setErrorBanner(data.error || 'Could not leave shared zone');
    }
  };

  const handleToggleZoneShared = async (zoneId: string, nextShared: boolean) => {
    setErrorBanner(null);
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_shared',
        zoneId,
        isShared: nextShared,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
    } else {
      setErrorBanner(data.error || 'Could not update Mutual Zone setting');
    }
  };

  const handleToggleMuteUser = async (mutedUserId: string) => {
    setErrorBanner(null);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_mute_user', mutedUserId }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
    } else {
      setErrorBanner(data.error || 'Could not update mute setting');
    }
  };

  const handleToggleMuteZone = async (zoneId: string) => {
    setErrorBanner(null);
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_mute_zone', zoneId }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
    } else {
      setErrorBanner(data.error || 'Could not mute zone');
    }
  };

  const handleToggleMemberInvites = async (zoneId: string, allow: boolean) => {
    setErrorBanner(null);
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_member_invites',
        zoneId,
        allowMemberInvites: allow,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
    } else {
      setErrorBanner(data.error || 'Could not update member invite setting');
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErrMsg(null);
    setEmailStatusMsg(null);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_email', email: emailInput.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setState(data);
      setEmailStatusMsg('Email updated');
    } else {
      setEmailErrMsg(data.error || 'Could not update email');
    }
  };

  const handleDeleteAccount = async () => {
    setErrorBanner(null);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_account' }),
    });
    if (res.ok) {
      window.location.reload();
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorBanner(data.error || 'Could not delete account');
    }
  };

  const handleUpdateZoneColor = async (zoneId: string, color: string) => {
    setState((prev) => ({
      ...prev,
      zones: (prev.zones || []).map((z) => (z.id === zoneId ? { ...z, color } : z)),
    }));
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_zone_color', zoneId, color }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const commitZoneDeletion = async (zoneId: string) => {
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_zone', zoneId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleDeleteZone = (zoneId: string) => {
    const currentZones = state.zones || [];
    if (currentZones.length <= 1) return;
    const index = currentZones.findIndex((z) => z.id === zoneId);
    if (index === -1) return;
    const targetZone = currentZones[index];

    if (deleteZoneTimerRef.current) {
      clearTimeout(deleteZoneTimerRef.current);
      deleteZoneTimerRef.current = null;
      if (pendingDeletedZone) {
        void commitZoneDeletion(pendingDeletedZone.zone.id);
      }
    }

    const childZoneIds = currentZones
      .filter((z) => z.parent_zone_id === zoneId)
      .map((z) => z.id);
    const wasSelectedFilter = selectedZoneFilter === zoneId;

    captureFlipPositions();
    setState((prev) => ({
      ...prev,
      zones: (prev.zones || [])
        .filter((z) => z.id !== zoneId)
        .map((z) =>
          z.parent_zone_id === zoneId ? { ...z, parent_zone_id: null } : z
        ),
    }));
    if (wasSelectedFilter) {
      setSelectedZoneFilter('all');
    }
    if (customizingZoneId === zoneId) {
      setCustomizingZoneId(null);
    }

    const undoKey = Date.now();
    setPendingDeletedZone({
      zone: targetZone,
      index,
      childZoneIds,
      wasSelectedFilter,
      key: undoKey,
    });

    deleteZoneTimerRef.current = setTimeout(() => {
      deleteZoneTimerRef.current = null;
      setPendingDeletedZone((curr) => (curr && curr.key === undoKey ? null : curr));
      void commitZoneDeletion(zoneId);
    }, 5000);
  };

  const handleUndoDeleteZone = () => {
    if (deleteZoneTimerRef.current) {
      clearTimeout(deleteZoneTimerRef.current);
      deleteZoneTimerRef.current = null;
    }
    if (!pendingDeletedZone) return;
    const { zone, index, childZoneIds, wasSelectedFilter } = pendingDeletedZone;

    captureFlipPositions();
    setState((prev) => {
      const updated = (prev.zones || []).map((z) =>
        childZoneIds.includes(z.id) ? { ...z, parent_zone_id: zone.id } : z
      );
      const copy = [...updated];
      copy.splice(Math.min(index, copy.length), 0, zone);
      return { ...prev, zones: copy };
    });
    if (wasSelectedFilter) {
      setSelectedZoneFilter(zone.id);
    }
    setPendingDeletedZone(null);
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if ((!text && !chatAttachment) || !selectedThreadId) return;

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_message',
        threadId: selectedThreadId,
        content: text,
        imageUrl: chatAttachment?.kind === 'image' ? chatAttachment.url : null,
        videoUrl: chatAttachment?.kind === 'video' ? chatAttachment.url : null,
        gifUrl: chatAttachment?.kind === 'gif' ? chatAttachment.url : null,
      }),
    });
    if (res.ok) {
      setState(await res.json());
      setChatInput('');
      setChatAttachment(null);
      setChatGifPickerOpen(false);
    }
  };

  const handleChatFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kind: 'image' | 'video' | 'gif' = file.type.startsWith('video/')
      ? 'video'
      : file.type === 'image/gif'
        ? 'gif'
        : 'image';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setChatAttachment({ kind, url: reader.result });
        setChatGifPickerOpen(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleMessageReaction = async (messageId: string, emoji: string) => {
    setOpenEmojiPickerMessageId(null);
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_message_reaction', messageId, emoji }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleCreateGroupChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_group',
        name: newGroupName.trim(),
        memberIds: newGroupMembers,
      }),
    });
    if (res.ok) {
      const updated: ZonedState = await res.json();
      setState(updated);
      setNewGroupName('');
      setNewGroupMembers([]);
      setShowNewGroupForm(false);
      if (updated.chatThreads && updated.chatThreads.length > 0) {
        setSelectedThreadId(updated.chatThreads[0].id);
      }
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate.trim()) return;
    const validEventZones = selectedEventZones.filter((id) => zones.some((z) => z.id === id));
    const targetZones =
      selectedZoneFilter !== 'all'
        ? [selectedZoneFilter]
        : validEventZones;

    if (targetZones.length === 0) {
      setErrorBanner('Select at least one Zone for this event.');
      return;
    }

    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_event',
        title: eventTitle.trim(),
        eventDate: eventDate.trim(),
        location: eventLocation.trim(),
        description: eventDescription.trim(),
        zoneIds: targetZones,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      captureFlipPositions();
      setState(data);
      setEventTitle('');
      setEventDate('');
      setEventLocation('');
      setEventDescription('');
      setShowEventForm(false);
    } else {
      setErrorBanner(data.error || 'Could not create event');
    }
  };

  const handleStartEditEvent = (ev: ZoneEventItem) => {
    setExpandedEventIds((prev) => ({ ...prev, [ev.id]: true }));
    setEditingEventId(ev.id);
    setEditEventTitle(ev.title);
    setEditEventDate(ev.event_date);
    setEditEventLocation(ev.location || '');
    setEditEventDescription(ev.description || '');
    setEditEventZones(
      ev.viewerZoneIds && ev.viewerZoneIds.length > 0
        ? ev.viewerZoneIds
        : state.zones?.[0]
        ? [state.zones[0].id]
        : []
    );
  };

  const handleUpdateEvent = async (eventId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!editEventTitle.trim() || !editEventDate.trim()) return;
    if (editEventZones.length === 0) {
      setErrorBanner('Select at least one Zone for this event.');
      return;
    }

    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_event',
        eventId,
        title: editEventTitle.trim(),
        eventDate: editEventDate.trim(),
        location: editEventLocation.trim(),
        description: editEventDescription.trim(),
        zoneIds: editEventZones,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      captureFlipPositions();
      setState(data);
      setEditingEventId(null);
    } else {
      setErrorBanner(data.error || 'Could not update event');
    }
  };

  const handleToggleEventRsvp = async (eventId: string) => {
    const me = state.currentUser;
    if (me) {
      captureFlipPositions();
      setState((prev) => ({
        ...prev,
        events: (prev.events || []).map((ev) => {
          if (ev.id !== eventId) return ev;
          const exists = ev.rsvps.some((r) => r.user_id === me.id);
          return {
            ...ev,
            rsvps: exists
              ? ev.rsvps.filter((r) => r.user_id !== me.id)
              : [
                  ...ev.rsvps,
                  {
                    user_id: me.id,
                    username: me.username,
                    display_name: me.display_name,
                    avatar_color: me.avatar_color,
                  },
                ],
          };
        }),
      }));
    }
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_rsvp', eventId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleRejectEvent = async (eventId: string) => {
    captureFlipPositions();
    const target = (state.events || []).find((ev) => ev.id === eventId);
    setState((prev) => ({
      ...prev,
      events: (prev.events || []).filter((ev) => ev.id !== eventId),
      rejectedEvents: target ? [target, ...(prev.rejectedEvents || [])] : prev.rejectedEvents,
      bookmarks: (prev.bookmarks || []).filter(
        (b) => !(b.item_type === 'event' && b.item_id === eventId)
      ),
    }));
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject_event', eventId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleRestoreEvent = async (eventId: string) => {
    captureFlipPositions();
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'restore_event', eventId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const commitEventDeletion = async (eventId: string) => {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_event', eventId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleDeleteEvent = (eventId: string) => {
    const currentEvents = state.events || [];
    const index = currentEvents.findIndex((ev) => ev.id === eventId);
    if (index === -1) return;
    const targetEvent = currentEvents[index];

    if (deleteEventTimerRef.current) {
      clearTimeout(deleteEventTimerRef.current);
      deleteEventTimerRef.current = null;
      if (pendingDeletedEvent) {
        void commitEventDeletion(pendingDeletedEvent.event.id);
      }
    }

    captureFlipPositions();
    if (editingEventId === eventId) {
      setEditingEventId(null);
    }
    setState((prev) => ({
      ...prev,
      events: (prev.events || []).filter((ev) => ev.id !== eventId),
      bookmarks: (prev.bookmarks || []).filter(
        (b) => !(b.item_type === 'event' && b.item_id === eventId)
      ),
    }));

    const undoKey = Date.now();
    setPendingDeletedEvent({
      event: targetEvent,
      index,
      key: undoKey,
    });

    deleteEventTimerRef.current = setTimeout(() => {
      deleteEventTimerRef.current = null;
      setPendingDeletedEvent((curr) => (curr && curr.key === undoKey ? null : curr));
      void commitEventDeletion(eventId);
    }, 5000);
  };

  const handleUndoDeleteEvent = () => {
    if (deleteEventTimerRef.current) {
      clearTimeout(deleteEventTimerRef.current);
      deleteEventTimerRef.current = null;
    }
    if (!pendingDeletedEvent) return;
    const { event, index } = pendingDeletedEvent;

    captureFlipPositions();
    setState((prev) => {
      const copy = [...(prev.events || [])];
      copy.splice(Math.min(index, copy.length), 0, event);
      return { ...prev, events: copy };
    });
    setPendingDeletedEvent(null);
  };

  const isItemBookmarked = (itemType: 'post' | 'event', itemId: string) => {
    return (state.bookmarks || []).some(
      (b) => b.item_type === itemType && b.item_id === itemId
    );
  };

  const handleToggleBookmark = async (itemType: 'post' | 'event', itemId: string) => {
    captureFlipPositions();
    setState((prev) => {
      const list = prev.bookmarks || [];
      const exists = list.some((b) => b.item_type === itemType && b.item_id === itemId);
      return {
        ...prev,
        bookmarks: exists
          ? list.filter((b) => !(b.item_type === itemType && b.item_id === itemId))
          : [{ item_type: itemType, item_id: itemId, created_at: Date.now() }, ...list],
      };
    });
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_bookmark', itemType, itemId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  if (!state.currentUser) {
    return (
      <main
        className="auth-screen"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.25rem',
        }}
      >
        <div
          style={{
            maxWidth: '880px',
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '2rem',
            alignItems: 'center',
          }}
        >
          {/* Left Hero Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', padding: '0.5rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/zoned_logo.jpg"
                alt="Zoned Logo"
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  objectFit: 'cover',
                  boxShadow: 'var(--shadow-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-serif), Georgia, serif',
                  fontSize: '2.65rem',
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                }}
              >
                Zoned
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-serif), Georgia, serif',
                fontSize: '1.85rem',
                fontWeight: 700,
                lineHeight: 1.25,
                color: 'var(--text-secondary)',
              }}
            >
              Your people. Your zones. Zero noise.
            </h1>
          </div>

          {/* Right Log In / Sign Up Card */}
          <div
            className="matrix-card"
            style={{
              padding: '2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-canvas)', padding: '0.3rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <button
                id="tab-auth-login"
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorBanner(null);
                }}
                className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1 }}
              >
                Log In
              </button>
              <button
                id="tab-auth-register"
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorBanner(null);
                }}
                className={`btn ${authMode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1 }}
              >
                Sign Up
              </button>
            </div>

            {errorBanner && (
              <div
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--zone-rose-bg)',
                  color: 'var(--zone-rose-text)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                {errorBanner}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {authMode === 'register' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Full Name
                  </label>
                  <input
                    id="auth-displayname-input"
                    className="input-field"
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Username
                </label>
                <input
                  id="auth-username-input"
                  className="input-field"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  required
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    E-mail
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    className="input-field"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Password
                </label>
                <input
                  id="auth-password-input"
                  type="password"
                  className="input-field"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                />
              </div>

              <button id="auth-submit-btn" type="submit" className="btn btn-primary" style={{ marginTop: '0.25rem', width: '100%' }}>
                {authMode === 'login' ? 'Log In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const currentUser = state.currentUser;
  const zones = state.zones || [];
  const mutuals = state.mutuals || [];
  const incomingRequests = state.incomingRequests || [];
  const otherUsers = state.otherUsers || [];
  const allPosts = state.posts || [];
  const allEvents = state.events || [];
  const chatThreads = state.chatThreads || [];
  const getThreadUnreadCount = (t: ChatThreadItem) => {
    const readAt = Math.max(t.lastReadAt || 0, chatReadAtByThread[t.id] || 0);
    return t.messages.filter((m) => m.sender_id !== currentUser.id && m.created_at > readAt).length;
  };
  const totalUnreadChats = chatThreads.reduce((acc, t) => acc + getThreadUnreadCount(t), 0);
  const myOwnPosts = allPosts.filter((p) => p.author_id === currentUser.id);

  // Organize zones hierarchically: root zones followed immediately by their branched sub-zones
  const rootZones = zones.filter((z) => !z.parent_zone_id);
  const getChildZones = (parentId: string) => zones.filter((z) => z.parent_zone_id === parentId);

  const filteredPosts =
    selectedZoneFilter === 'all'
      ? allPosts
      : allPosts.filter((p) => p.viewerZoneIds.includes(selectedZoneFilter));

  const filteredEvents = (
    selectedZoneFilter === 'all'
      ? allEvents
      : allEvents.filter((ev) => ev.viewerZoneIds.includes(selectedZoneFilter))
  )
    .slice()
    .sort((a, b) => {
      const aGoing = a.rsvps.some((r) => r.user_id === currentUser.id) ? 1 : 0;
      const bGoing = b.rsvps.some((r) => r.user_id === currentUser.id) ? 1 : 0;
      if (bGoing !== aGoing) {
        return bGoing - aGoing;
      }
      return parseEventTimestamp(a.event_date) - parseEventTimestamp(b.event_date);
    });

  const upcomingEvents = filteredEvents.filter(
    (ev) => parseEventTimestamp(ev.event_date) < Number.MAX_SAFE_INTEGER / 3
  );
  const pastEvents = filteredEvents.filter(
    (ev) => parseEventTimestamp(ev.event_date) >= Number.MAX_SAFE_INTEGER / 3
  );
  const visibleSidebarEvents = eventsTab === 'past' ? pastEvents : upcomingEvents;

  const activeZoneObj =
    selectedZoneFilter !== 'all' ? zones.find((z) => z.id === selectedZoneFilter) || null : null;
  const activeZonePalette =
    activePage === 'home' && activeZoneObj ? getZonePalette(activeZoneObj.color) : null;

  const unreadPosts = filteredPosts.filter(
    (p) => p.author_id !== currentUser.id && p.created_at > currentUser.last_seen_post_at
  );
  const earlierPosts = filteredPosts.filter(
    (p) => p.author_id === currentUser.id || p.created_at <= currentUser.last_seen_post_at
  );
  const hasNewInFeed = allPosts.some(
    (p) => p.author_id !== currentUser.id && p.created_at > currentUser.last_seen_post_at
  );

  const activeThread =
    chatThreads.find((t) => t.id === selectedThreadId) || chatThreads[0] || null;

  // Filter search candidates by searchQuery while preserving "most mutual friends first" order
  const matchingCandidates = otherUsers.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase().replace(/^@/, '');
    return (
      u.username.toLowerCase().includes(q) ||
      u.display_name.toLowerCase().includes(q) ||
      u.bio.toLowerCase().includes(q)
    );
  });

  const formatZoneLabel = (zone: ZoneItem) => {
    return zone.name;
  };

  const renderZoneBadge = (z: { id: string; name: string; color: string }) => {
    const fullZone = zones.find((zi) => zi.id === z.id);
    const pal = getZonePalette(fullZone ? fullZone.color : z.color);
    return (
      <span
        key={z.id}
        className="zone-pill"
        style={{
          background: pal.soft,
          color: pal.hex,
          border: `1px solid ${pal.border}`,
        }}
      >
        <span className="zone-pill-dot" style={{ background: pal.hex }} />
        {fullZone ? formatZoneLabel(fullZone) : z.name}
      </span>
    );
  };

  const openUserProfile = (userId: string) => {
    if (currentUser && userId === currentUser.id) {
      setViewingProfileUserId(null);
    } else {
      setViewingProfileUserId(userId);
    }
    setActivePage('profile');
  };

  const openDmWithUser = (userId: string) => {
    const existingDm = chatThreads.find(
      (t) => !t.isGroup && t.participants.some((p) => p.id === userId)
    );
    if (existingDm) {
      setSelectedThreadId(existingDm.id);
    }
    setActivePage('chat');
  };

  const handleTogglePinPost = async (postId: string) => {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_pin_post', postId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleRenameGroup = async (threadId: string) => {
    const clean = groupRenameInput.trim();
    if (!clean) return;
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'rename_group', threadId, name: clean }),
    });
    if (res.ok) {
      setState(await res.json());
      setGroupRenameInput('');
    }
  };

  const handleAddGroupMember = async (threadId: string, memberId: string) => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_group_member', threadId, memberId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleLeaveGroup = async (threadId: string) => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'leave_group', threadId }),
    });
    if (res.ok) {
      const next = (await res.json()) as ZonedState;
      setState(next);
      setShowGroupManage(false);
      setSelectedThreadId(next.chatThreads?.[0]?.id || '');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_comment', commentId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_message', messageId }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const renderPostCard = (post: FeedPost, options?: { compact?: boolean }) => {
    const isCompact = Boolean(options?.compact);
    const isCommentsOpen = openCommentsMap[post.id] || post.comments.length > 0;
    const primaryEmojis = ['❤️', '😂', '🔥', '👏', '😮', '😢', '🎉', '☕'];
    const extraEmojis = ['💯', '🙌', '😍', '🤔', '🥳', '✨', '🤝', '🫡'];
    const activeExtraEmojis = Array.from(
      new Set(
        post.reactions
          .map((r) => r.emoji)
          .filter((em) => !primaryEmojis.includes(em))
      )
    );
    const visibleEmojis = [...primaryEmojis, ...activeExtraEmojis];
    const isEmojiPickerOpen = openEmojiPickerPostId === post.id;

    return (
      <article
        key={post.id}
        id={`post-card-${post.id}`}
        data-flip-id={`post-${post.id}`}
        className="post-card anim-slide-in"
        style={
          isCompact
            ? {
                padding: '0.9rem 1.05rem',
                gap: '0.6rem',
                maxWidth: '580px',
              }
            : undefined
        }
      >
        <div className="post-header">
          <div
            className="post-author-group"
            onClick={() => openUserProfile(post.author_id)}
            style={{ cursor: 'pointer' }}
            title={`View ${post.author_display_name.replace(' (You)', '')}'s profile`}
          >
            <div
              className="avatar-circle"
              style={{
                backgroundColor: post.author_avatar_color,
                ...(isCompact ? { width: '32px', height: '32px', fontSize: '0.74rem' } : {}),
              }}
            >
              {getInitials(post.author_display_name)}
            </div>
            <div>
              <div
                className="post-author-name"
                style={isCompact ? { fontSize: '0.88rem' } : undefined}
              >
                <span>{post.author_display_name.replace(' (You)', '')}</span>
              </div>
              <div className="post-meta-line">
                <span style={{ fontFamily: 'var(--font-mono), monospace' }}>@{post.author_username}</span>
                <span>·</span>
                <span>{formatTimeAgo(post.created_at)}</span>
                {post.expires_at && (
                  <>
                    <span>·</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        color: 'var(--accent-primary)',
                        fontWeight: 600,
                      }}
                      title="Temporary post"
                    >
                      <Clock size={12} />
                      <span>{formatExpiresIn(post.expires_at)}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="post-badges">
            {post.is_pinned && (
              <span
                className="zone-pill"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--accent-border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                }}
              >
                <Pin size={10} />
                <span>Pinned</span>
              </span>
            )}
            {userPrefs.showZoneBadges && (post.is_all_zones ? (
              <span
                className="zone-pill"
                style={{
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                All
              </span>
            ) : post.isOwnPost
              ? post.authorTargetZones.map(renderZoneBadge)
              : post.viewerZoneBadges.map(renderZoneBadge))}

            {(post.isOwnPost ||
              zones.some(
                (z) => z.is_shared && z.isOwner && post.viewerZoneIds.includes(z.id)
              )) && (
              <button
                type="button"
                onClick={() => handleTogglePinPost(post.id)}
                className="btn btn-ghost btn-sm"
                style={post.is_pinned ? { color: 'var(--accent-primary)' } : undefined}
                title={post.is_pinned ? 'Unpin post' : 'Pin post to top'}
              >
                <Pin size={14} />
              </button>
            )}

            {post.isOwnPost && (
              <>
                <button
                  id={`edit-post-${post.id}`}
                  type="button"
                  onClick={() => {
                    setEditingPostId(post.id);
                    setEditPostText(post.content || '');
                  }}
                  className="btn btn-ghost btn-sm"
                  title="Edit post"
                >
                  <Pencil size={14} />
                </button>
                <button
                  id={`delete-post-${post.id}`}
                  type="button"
                  onClick={() => setConfirmDeletePostId(post.id)}
                  className="btn btn-ghost btn-sm"
                  title="Delete post"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        {editingPostId === post.id ? (
          <form
            onSubmit={(e) => handleUpdatePost(post.id, e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}
          >
            <textarea
              className="composer-textarea"
              rows={2}
              value={editPostText}
              onChange={(e) => setEditPostText(e.target.value)}
              style={{ minHeight: '64px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
              <button
                type="button"
                onClick={() => {
                  setEditingPostId(null);
                  setEditPostText('');
                }}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Save
              </button>
            </div>
          </form>
        ) : (
          post.content && (
            <p
              className="post-body"
              style={isCompact ? { fontSize: '0.86rem', lineHeight: 1.48 } : undefined}
            >
              {post.content}
            </p>
          )
        )}

        {post.image_url && (
          <div className="post-image-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt="Post attachment"
              className="post-image"
              onClick={() => setLightboxUrl(post.image_url!)}
              style={{
                cursor: 'zoom-in',
                ...(isCompact ? { maxHeight: '240px', objectFit: 'cover' } : {}),
              }}
            />
          </div>
        )}

        {post.video_url && (
          <div className="post-image-wrap">
            <video
              src={post.video_url}
              controls
              playsInline
              autoPlay={userPrefs.autoPlayVideos}
              muted={userPrefs.autoPlayVideos}
              loop={userPrefs.autoPlayVideos}
              style={{
                width: '100%',
                maxHeight: isCompact ? '240px' : '430px',
                display: 'block',
                background: '#09090b',
              }}
            />
          </div>
        )}

        <div className="post-actions-bar">
          <div className="reaction-group" style={{ flexWrap: 'wrap' }}>
            {visibleEmojis.map((emoji) => {
              const matching = post.reactions.filter((r) => r.emoji === emoji);
              const myReaction = matching.some((r) => r.user_id === currentUser.id);
              return (
                <button
                  key={emoji}
                  id={`react-${post.id}-${emoji}`}
                  type="button"
                  onClick={() => handleToggleReaction(post.id, emoji)}
                  className={`reaction-btn ${myReaction ? 'active' : ''}`}
                >
                  <span>{emoji}</span>
                  {matching.length > 0 && <span>{matching.length}</span>}
                </button>
              );
            })}

            {/* Floating Bubble Popover Anchored to the + Button */}
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <button
                id={`more-emojis-${post.id}`}
                type="button"
                onClick={() =>
                  setOpenEmojiPickerPostId(isEmojiPickerOpen ? null : post.id)
                }
                className="reaction-btn"
                title="More emojis"
              >
                <span>+</span>
              </button>

              {isEmojiPickerOpen && (
                <div
                  className="anim-emoji-bubble"
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '188px',
                    padding: '0.5rem',
                    borderRadius: '18px',
                    background: '#ffffff',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'var(--shadow-float)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '0.3rem',
                    zIndex: 50,
                  }}
                >
                  {extraEmojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleToggleReaction(post.id, emoji)}
                      className="reaction-btn"
                      style={{ justifyContent: 'center', padding: '0.35rem 0' }}
                    >
                      <span>{emoji}</span>
                    </button>
                  ))}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '-6px',
                      left: '50%',
                      transform: 'translateX(-50%) rotate(45deg)',
                      width: '11px',
                      height: '11px',
                      background: '#ffffff',
                      borderRight: '1px solid var(--border-subtle)',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              id={`toggle-comments-${post.id}`}
              type="button"
              onClick={() =>
                setOpenCommentsMap((prev) => ({
                  ...prev,
                  [post.id]: !isCommentsOpen,
                }))
              }
              className="btn btn-ghost btn-sm"
            >
              <MessageSquare size={14} />
              <span>
                {post.comments.length > 0
                  ? `${post.comments.length} ${post.comments.length === 1 ? 'Reply' : 'Replies'}`
                  : 'Reply'}
              </span>
            </button>

            <button
              id={`bookmark-post-${post.id}`}
              type="button"
              onClick={() => handleToggleBookmark('post', post.id)}
              className="btn btn-ghost btn-sm"
              style={{
                color: isItemBookmarked('post', post.id)
                  ? 'var(--accent-primary)'
                  : 'var(--text-secondary)',
              }}
              title={
                isItemBookmarked('post', post.id)
                  ? 'Remove from Bookmarks'
                  : 'Save to Bookmarks'
              }
            >
              <Bookmark
                size={14}
                fill={isItemBookmarked('post', post.id) ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>

        {isCommentsOpen && (() => {
          const allPostComments = post.comments || [];
          const rootComments = allPostComments.filter((c) => !c.parent_comment_id);
          const getReplies = (parentId: string) =>
            allPostComments.filter((c) => c.parent_comment_id === parentId);
          const commentPrimaryEmojis = ['❤️', '😂', '🔥', '👏'];
          const commentExtraEmojis = ['😮', '😢', '🎉', '☕', '💯', '🙌', '😍', '✨'];

          const renderCommentItem = (c: PostComment, depth = 0): React.ReactNode => {
            const cReactions = c.reactions || [];
            const activeExtra = Array.from(
              new Set(
                cReactions
                  .map((r) => r.emoji)
                  .filter((em) => !commentPrimaryEmojis.includes(em))
              )
            );
            const shownCommentEmojis = [...commentPrimaryEmojis, ...activeExtra];
            const isCommentPickerOpen = openEmojiPickerCommentId === c.id;
            const replies = getReplies(c.id);
            const parentComment = c.parent_comment_id
              ? allPostComments.find((pc) => pc.id === c.parent_comment_id)
              : null;

            return (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  marginLeft: depth > 0 ? `${Math.min(depth, 3) * 1.15}rem` : 0,
                  paddingLeft: depth > 0 ? '0.6rem' : 0,
                  borderLeft: depth > 0 ? '2px solid var(--border-subtle)' : 'none',
                }}
              >
                <div
                  className="comment-item anim-slide-in"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                    padding: '0.5rem 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    background: '#ffffff',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => openUserProfile(c.author_id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      title={`View ${c.author_display_name}'s profile`}
                    >
                      <div
                        className="avatar-circle sm"
                        style={{
                          width: '22px',
                          height: '22px',
                          fontSize: '0.62rem',
                          backgroundColor: c.author_avatar_color,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(c.author_display_name)}
                      </div>
                      <span className="comment-author" style={{ fontSize: '0.78rem' }}>
                        {c.author_display_name}{' '}
                        <span
                          style={{
                            fontWeight: 400,
                            color: 'var(--text-muted)',
                            fontFamily: 'var(--font-mono), monospace',
                          }}
                        >
                          @{c.author_username}
                        </span>
                      </span>
                    </button>
                    {parentComment && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          color: 'var(--text-muted)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.15rem',
                        }}
                      >
                        <CornerDownRight size={10} />
                        <span>@{parentComment.author_username}</span>
                      </span>
                    )}
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                      {formatTimeAgo(c.created_at)}
                    </span>
                  </div>

                  {c.content && (
                    <div
                      className="comment-text"
                      style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.45 }}
                    >
                      {c.content}
                    </div>
                  )}

                  {c.gif_url && (
                    <div style={{ maxWidth: '210px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.gif_url} alt="Comment GIF" style={{ width: '100%', display: 'block' }} />
                    </div>
                  )}

                  {c.image_url && (
                    <div style={{ maxWidth: '230px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.image_url}
                        alt="Comment photo"
                        onClick={() => setLightboxUrl(c.image_url!)}
                        style={{ width: '100%', display: 'block', cursor: 'zoom-in' }}
                      />
                    </div>
                  )}

                  {c.video_url && (
                    <div style={{ maxWidth: '250px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-subtle)', background: '#09090b' }}>
                      <video src={c.video_url} controls playsInline style={{ width: '100%', maxHeight: '220px', display: 'block' }} />
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.35rem',
                      flexWrap: 'wrap',
                      paddingTop: '0.15rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {shownCommentEmojis.map((emoji) => {
                        const matching = cReactions.filter((r) => r.emoji === emoji);
                        const mine = matching.some((r) => r.user_id === currentUser.id);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleToggleCommentReaction(c.id, emoji)}
                            className={`reaction-btn ${mine ? 'active' : ''}`}
                            style={{ padding: '0.1rem 0.42rem', fontSize: '0.7rem' }}
                          >
                            <span>{emoji}</span>
                            {matching.length > 0 && <span>{matching.length}</span>}
                          </button>
                        );
                      })}

                      <div style={{ position: 'relative', display: 'inline-flex' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenEmojiPickerCommentId(isCommentPickerOpen ? null : c.id)
                          }
                          className="reaction-btn"
                          style={{ padding: '0.1rem 0.42rem', fontSize: '0.7rem' }}
                          title="More reactions"
                        >
                          <span>+</span>
                        </button>
                        {isCommentPickerOpen && (
                          <div
                            className="anim-emoji-bubble"
                            style={{
                              position: 'absolute',
                              bottom: 'calc(100% + 8px)',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              width: '164px',
                              padding: '0.4rem',
                              borderRadius: '14px',
                              background: '#ffffff',
                              border: '1px solid var(--border-subtle)',
                              boxShadow: 'var(--shadow-float)',
                              display: 'grid',
                              gridTemplateColumns: 'repeat(4, 1fr)',
                              gap: '0.25rem',
                              zIndex: 60,
                            }}
                          >
                            {commentExtraEmojis.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => handleToggleCommentReaction(c.id, emoji)}
                                className="reaction-btn"
                                style={{ justifyContent: 'center', padding: '0.25rem 0', fontSize: '0.76rem' }}
                              >
                                <span>{emoji}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToCommentByPost((prev) => ({
                            ...prev,
                            [post.id]: {
                              id: c.id,
                              username: c.author_username,
                              displayName: c.author_display_name,
                            },
                          }));
                          const inputEl = document.getElementById(`comment-input-${post.id}`);
                          if (inputEl) inputEl.focus();
                        }}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '0.1rem 0.4rem', fontSize: '0.71rem' }}
                      >
                        <CornerDownRight size={11} />
                        <span>Reply</span>
                      </button>
                      {(c.author_id === currentUser.id || post.isOwnPost) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '0.1rem 0.35rem', fontSize: '0.71rem', color: 'var(--zone-rose-text)' }}
                          title="Delete comment"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {replies.map((reply) => renderCommentItem(reply, depth + 1))}
              </div>
            );
          };

          const replyingTo = replyingToCommentByPost[post.id] || null;
          const pendingImg = commentImages[post.id] || null;
          const pendingVid = commentVideos[post.id] || null;
          const pendingGif = commentGifs[post.id] || null;
          const isGifPickerOpen = openGifPickerPostId === post.id;

          return (
            <div className="comments-section anim-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {rootComments.map((c) => renderCommentItem(c, 0))}

              <form
                onSubmit={(e) => handleAddComment(post.id, e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  paddingTop: '0.25rem',
                }}
              >
                {replyingTo && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.28rem 0.55rem',
                      borderRadius: 'var(--radius-sm)',
                      background: '#ffffff',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.73rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <CornerDownRight size={12} color="var(--accent-primary)" />
                      <span>
                        Replying to <strong>@{replyingTo.username}</strong>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyingToCommentByPost((prev) => ({ ...prev, [post.id]: null }))
                      }
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      title="Cancel reply"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}

                {(pendingImg || pendingVid || pendingGif) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {pendingGif && (
                      <div style={{ position: 'relative', display: 'inline-block', maxWidth: '150px' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pendingGif}
                          alt="Selected GIF"
                          style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}
                        />
                        <button
                          type="button"
                          onClick={() => setCommentGifs((prev) => ({ ...prev, [post.id]: null }))}
                          className="btn btn-secondary btn-sm"
                          style={{ position: 'absolute', top: '4px', right: '4px', padding: '0.1rem 0.25rem' }}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    )}
                    {pendingImg && (
                      <div style={{ position: 'relative', display: 'inline-block', maxWidth: '150px' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pendingImg}
                          alt="Comment photo preview"
                          style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}
                        />
                        <button
                          type="button"
                          onClick={() => setCommentImages((prev) => ({ ...prev, [post.id]: null }))}
                          className="btn btn-secondary btn-sm"
                          style={{ position: 'absolute', top: '4px', right: '4px', padding: '0.1rem 0.25rem' }}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    )}
                    {pendingVid && (
                      <div style={{ position: 'relative', display: 'inline-block', maxWidth: '180px' }}>
                        <video
                          src={pendingVid}
                          controls
                          playsInline
                          style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: '#09090b' }}
                        />
                        <button
                          type="button"
                          onClick={() => setCommentVideos((prev) => ({ ...prev, [post.id]: null }))}
                          className="btn btn-secondary btn-sm"
                          style={{ position: 'absolute', top: '4px', right: '4px', padding: '0.1rem 0.25rem' }}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {isGifPickerOpen && (
                  <div
                    className="anim-pop-in"
                    style={{
                      padding: '0.55rem',
                      borderRadius: 'var(--radius-md)',
                      background: '#ffffff',
                      border: '1px solid var(--border-strong)',
                      boxShadow: 'var(--shadow-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        Choose a GIF
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenGifPickerPostId(null)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '0.4rem',
                      }}
                    >
                      {PRESET_GIFS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setCommentGifs((prev) => ({ ...prev, [post.id]: g.url }));
                            setOpenGifPickerPostId(null);
                          }}
                          style={{
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            padding: 0,
                            background: 'none',
                            cursor: 'pointer',
                          }}
                          title={g.label}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={g.url} alt={g.label} style={{ width: '100%', display: 'block' }} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="comment-form" style={{ alignItems: 'center' }}>
                  <div
                    className="avatar-circle sm"
                    style={{
                      width: '26px',
                      height: '26px',
                      fontSize: '0.68rem',
                      backgroundColor: currentUser.avatar_color,
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(currentUser.display_name)}
                  </div>
                  <input
                    id={`comment-input-${post.id}`}
                    className="input-field"
                    placeholder={
                      replyingTo
                        ? `Reply to @${replyingTo.username}...`
                        : 'Write a reply...'
                    }
                    value={commentInputs[post.id] || ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                  />

                  <label
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '0.28rem 0.4rem', cursor: 'pointer' }}
                    title="Attach image or GIF file"
                  >
                    <ImageIcon size={14} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCommentImageUpload(post.id, e)}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <label
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '0.28rem 0.4rem', cursor: 'pointer' }}
                    title="Attach video"
                  >
                    <Video size={14} />
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleCommentVideoUpload(post.id, e)}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenGifPickerPostId(isGifPickerOpen ? null : post.id)
                    }
                    className={`btn ${isGifPickerOpen ? 'btn-primary' : 'btn-ghost'} btn-sm`}
                    style={{ padding: '0.22rem 0.45rem', fontSize: '0.7rem', fontWeight: 800 }}
                    title="Pick an animated GIF"
                  >
                    GIF
                  </button>

                  <button id={`comment-submit-${post.id}`} type="submit" className="btn btn-secondary btn-sm">
                    Send
                  </button>
                </div>
              </form>
            </div>
          );
        })()}
      </article>
    );
  };

  const handleSaveCustomizeZone = async (zoneId: string, name: string, color: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setState((prev) => ({
      ...prev,
      zones: (prev.zones || []).map((z) =>
        z.id === zoneId ? { ...z, name: cleanName, color } : z
      ),
    }));
    setCustomizingZoneId(null);
    const res = await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_zone', zoneId, name: cleanName, color }),
    });
    if (res.ok) {
      setState(await res.json());
    }
  };

  const renderZoneCard = (z: ZoneItem, isChild: boolean) => {
    const members = mutuals.filter((m) => z.memberIds.includes(m.id));
    const isExpanded = expandedZoneId === z.id;
    const isCustomizing = customizingZoneId === z.id;
    const isShared = Boolean(z.is_shared);
    const isOwner = z.isOwner !== false;
    const pal = getZonePalette(z.color);
    const activeEditPal = getZonePalette(isCustomizing ? customizeZoneColor : z.color);

    return (
      <div
        key={z.id}
        data-flip-id={`zone-${z.id}`}
        className="anim-slide-in"
        style={{
          padding: '0.65rem 0.75rem',
          marginLeft: isChild ? '1rem' : 0,
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderLeft: isChild ? `3px solid ${pal.hex}` : '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
            {isChild && <GitBranch size={12} color="var(--text-muted)" />}
            <button
              type="button"
              onClick={() => {
                if (!isOwner) return;
                if (isCustomizing) {
                  setCustomizingZoneId(null);
                } else {
                  setCustomizingZoneId(z.id);
                  setCustomizeZoneName(z.name);
                  setCustomizeZoneColor(pal.hex);
                }
              }}
              className="zone-pill"
              title={isOwner ? `Click to customize ${z.name} (name & color)` : z.name}
              style={{
                background: pal.soft,
                color: pal.hex,
                border: `1px solid ${pal.border}`,
                cursor: isOwner ? 'pointer' : 'default',
              }}
            >
              <span className="zone-pill-dot" style={{ background: pal.hex }} />
              {z.name}
            </button>
            {isShared && (
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Shared
              </span>
            )}
            {isShared && !z.isMuted && (z.unreadCount || 0) > 0 && !userPrefs.quietMode && (
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  padding: '0.08rem 0.38rem',
                  borderRadius: 'var(--radius-pill)',
                  background: '#ef4444',
                  color: '#ffffff',
                }}
                title={`${z.unreadCount} new post(s) in ${z.name}`}
              >
                {z.unreadCount}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
            {isShared && (
              <button
                type="button"
                onClick={() => {
                  setSelectedZoneFilter(z.id);
                  setActivePage('home');
                }}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.18rem 0.48rem', fontSize: '0.7rem', background: '#ffffff' }}
                title={`Open ${z.name} shared feed`}
              >
                Feed
              </button>
            )}

            {isShared && (
              <button
                type="button"
                onClick={() => handleToggleMuteZone(z.id)}
                className="btn btn-ghost btn-sm"
                style={{
                  padding: '0.18rem 0.4rem',
                  fontSize: '0.68rem',
                  color: z.isMuted ? 'var(--zone-amber-text)' : 'var(--text-muted)',
                }}
                title={z.isMuted ? `Unmute ${z.name}` : `Mute ${z.name} alerts`}
              >
                {z.isMuted ? 'Muted' : 'Mute'}
              </button>
            )}

            {isOwner || (isShared && z.allow_member_invites) ? (
              <button
                type="button"
                onClick={() => setExpandedZoneId(isExpanded ? null : z.id)}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.18rem 0.48rem', fontSize: '0.7rem', background: '#ffffff' }}
                title={isOwner ? 'Assign or remove connections in this Zone' : 'Invite mutuals to this Shared Zone'}
              >
                {isExpanded ? 'Done' : isOwner ? `People (${isShared ? z.memberIds.length : members.length})` : `Invite (${z.memberIds.length})`}
              </button>
            ) : (
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  padding: '0 0.25rem',
                }}
              >
                {z.memberIds.length} members
              </span>
            )}

            {isOwner && !isChild && (
              <button
                type="button"
                onClick={() => {
                  setNewZoneParentId(z.id);
                  setNewZoneColor(pal.hex);
                  setShowZoneBuilder(true);
                }}
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.18rem 0.35rem' }}
                title={`Branch a sub-zone off ${z.name}`}
              >
                <GitBranch size={13} />
              </button>
            )}

            {isOwner ? (
              zones.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteZone(z.id)}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.18rem 0.35rem' }}
                  title="Delete Zone"
                >
                  <Trash2 size={12} />
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => handleLeaveSharedZone(z.id)}
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.18rem 0.4rem', fontSize: '0.68rem', color: '#e11d48' }}
                title="Leave shared Mutual Zone"
              >
                Leave
              </button>
            )}
          </div>
        </div>

        {/* Pop-out Customize Menu when clicking the Zone badge */}
        {isCustomizing && (
          <div
            className="anim-pop-in"
            style={{
              marginTop: '0.25rem',
              padding: '0.7rem',
              borderRadius: 'var(--radius-md)',
              background: '#ffffff',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-float)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
              zIndex: 40,
            }}
          >
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Customize Zone
            </div>
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Name
              </label>
              <input
                className="input-field"
                value={customizeZoneName}
                onChange={(e) => setCustomizeZoneName(e.target.value)}
                style={{ marginTop: '0.2rem', padding: '0.38rem 0.6rem', fontSize: '0.78rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Accent Color
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                {QUICK_COLOR_SWATCHES.map((swatch) => {
                  const isSel = activeEditPal.hex.toLowerCase() === swatch.toLowerCase();
                  return (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setCustomizeZoneColor(swatch)}
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: swatch,
                        border: isSel ? '2px solid #09090b' : '2px solid #ffffff',
                        boxShadow: isSel ? '0 0 0 1.5px #09090b' : '0 0 0 1px var(--border-strong)',
                        cursor: 'pointer',
                      }}
                      title={swatch}
                    />
                  );
                })}
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    padding: '0.12rem 0.45rem',
                    borderRadius: 'var(--radius-pill)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  title="Pick any custom accent color"
                >
                  <input
                    type="color"
                    value={activeEditPal.hex}
                    onChange={(e) => setCustomizeZoneColor(e.target.value)}
                    style={{
                      width: '15px',
                      height: '15px',
                      border: 'none',
                      padding: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  />
                  <span>Custom</span>
                </label>
              </div>
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.72rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                cursor: 'pointer',
                padding: '0.15rem 0',
              }}
            >
              <input
                type="checkbox"
                checked={isShared}
                onChange={() => handleToggleZoneShared(z.id, !isShared)}
              />
              <span>Shared Mutual Zone (shared group feed)</span>
            </label>
            {isShared && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  paddingLeft: '0.2rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(z.allow_member_invites)}
                  onChange={() => handleToggleMemberInvites(z.id, !z.allow_member_invites)}
                />
                <span>Allow members to invite their mutuals</span>
              </label>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', paddingTop: '0.15rem' }}>
              <button
                type="button"
                onClick={() => setCustomizingZoneId(null)}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveCustomizeZone(z.id, customizeZoneName, activeEditPal.hex)}
                className="btn btn-primary btn-sm"
                style={{
                  padding: '0.22rem 0.65rem',
                  fontSize: '0.72rem',
                  background: activeEditPal.hex,
                }}
              >
                Save
              </button>
            </div>
          </div>
        )}

        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {members.length > 0 ? members.map((m) => `@${m.username}`).join(', ') : 'No connections assigned yet'}
        </div>

        {isExpanded && (
          <div
            style={{
              paddingTop: '0.45rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.35rem',
            }}
          >
            {mutuals.map((m) => {
              const inZone = z.memberIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleToggleZoneMember(z.id, m.id)}
                  className={`zone-select-chip ${inZone ? 'selected' : ''}`}
                  style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                >
                  <span>{m.display_name}</span>
                  {inZone ? <Check size={11} color="var(--accent-primary)" /> : <Plus size={11} />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderEventCard = (ev: ZoneEventItem) => {
    const isGoing = ev.rsvps.some((r) => r.user_id === currentUser.id);
    const isExpanded = Boolean(expandedEventIds[ev.id]);
    const isSaved = isItemBookmarked('event', ev.id);
    const toggleExpand = () =>
      setExpandedEventIds((prev) => ({
        ...prev,
        [ev.id]: !prev[ev.id],
      }));

    return (
      <div
        key={ev.id}
        data-flip-id={`event-${ev.id}`}
        className="anim-slide-in"
        style={{
          padding: '0.7rem 0.8rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-elevated)',
          border: isExpanded
            ? '1px solid var(--border-strong)'
            : '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
            {ev.viewerZoneBadges.map((zb) => {
              const fullZ = zones.find((z) => z.id === zb.id);
              const pal = getZonePalette(fullZ ? fullZ.color : zb.color);
              return (
                <span
                  key={zb.id}
                  className="zone-pill"
                  style={{
                    fontSize: '0.68rem',
                    padding: '0.12rem 0.48rem',
                    background: pal.soft,
                    color: pal.hex,
                    border: `1px solid ${pal.border}`,
                  }}
                >
                  <span className="zone-pill-dot" style={{ background: pal.hex }} />
                  {zb.name}
                </span>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
            <button
              id={`bookmark-event-${ev.id}`}
              type="button"
              onClick={() => handleToggleBookmark('event', ev.id)}
              className="btn btn-ghost btn-sm"
              style={{
                padding: '0.12rem 0.28rem',
                color: isSaved ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
              title={isSaved ? 'Remove event from Bookmarks' : 'Save event to Bookmarks'}
            >
              <Bookmark size={12} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={toggleExpand}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleExpand();
            }
          }}
          style={{
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
          }}
          title={isExpanded ? 'Click to collapse event details' : 'Click to expand description & people going'}
        >
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
            {ev.title}
          </div>

          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
            {ev.event_date}
          </div>

          {ev.location && (
            <div
              style={{
                fontSize: '0.74rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              <MapPin size={11} />
              <span>{ev.location}</span>
            </div>
          )}

          {!isExpanded && ev.description && (
            <div
              style={{
                fontSize: '0.74rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.4,
                marginTop: '0.1rem',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {ev.description}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '0.35rem',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={toggleExpand}
            style={{
              background: 'none',
              border: 'none',
              padding: '0.1rem 0',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
            }}
            title="See everyone going to this event"
          >
            <span>
              {ev.rsvps.length} going ·{' '}
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  openUserProfile(ev.creator_id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    openUserProfile(ev.creator_id);
                  }
                }}
                style={{ textDecoration: 'underline', textUnderlineOffset: '2px', cursor: 'pointer' }}
                title={`View @${ev.creator_username}'s profile`}
              >
                @{ev.creator_username}
              </span>
            </span>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              {isExpanded ? '▴' : '▾'}
            </span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            {!ev.isOwnEvent && (
              <button
                id={`reject-event-${ev.id}`}
                type="button"
                onClick={() => handleRejectEvent(ev.id)}
                className="btn btn-ghost btn-sm"
                style={{
                  padding: '0.18rem 0.45rem',
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                }}
                title="Permanently reject and hide this event"
              >
                Reject
              </button>
            )}
            <button
              type="button"
              onClick={() => handleToggleEventRsvp(ev.id)}
              className={`btn btn-sm ${isGoing ? 'btn-secondary' : 'btn-primary'}`}
              style={{ padding: '0.18rem 0.52rem', fontSize: '0.72rem' }}
            >
              {isGoing ? 'Going ✓' : 'Join'}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div
            className="anim-slide-in"
            style={{
              marginTop: '0.15rem',
              padding: '0.55rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => handleDownloadEventIcs(ev)}
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.16rem 0.45rem', fontSize: '0.68rem' }}
                title="Download .ics calendar file"
              >
                <Download size={11} />
                <span>Add to Calendar (.ics)</span>
              </button>
            </div>
            {ev.description && editingEventId !== ev.id && (
              <div
                style={{
                  fontSize: '0.74rem',
                  color: 'var(--text-primary)',
                  lineHeight: 1.45,
                  paddingBottom: '0.4rem',
                  borderBottom: '1px solid var(--border-subtle)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {ev.description}
              </div>
            )}

            {ev.isOwnEvent && (
              <div
                style={{
                  paddingBottom: '0.45rem',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                {editingEventId === ev.id ? (
                  <form
                    onSubmit={(e) => handleUpdateEvent(ev.id, e)}
                    className="anim-pop-in"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Edit Event
                    </div>
                    <input
                      className="input-field"
                      placeholder="Event title"
                      value={editEventTitle}
                      onChange={(e) => setEditEventTitle(e.target.value)}
                      required
                      style={{ padding: '0.35rem 0.55rem', fontSize: '0.76rem' }}
                    />
                    <input
                      className="input-field"
                      placeholder="Date & time"
                      value={editEventDate}
                      onChange={(e) => setEditEventDate(e.target.value)}
                      required
                      style={{ padding: '0.35rem 0.55rem', fontSize: '0.76rem' }}
                    />
                    <input
                      className="input-field"
                      placeholder="Location (optional)"
                      value={editEventLocation}
                      onChange={(e) => setEditEventLocation(e.target.value)}
                      style={{ padding: '0.35rem 0.55rem', fontSize: '0.76rem' }}
                    />
                    <textarea
                      className="input-field"
                      rows={2}
                      placeholder="Description"
                      value={editEventDescription}
                      onChange={(e) => setEditEventDescription(e.target.value)}
                      style={{ padding: '0.35rem 0.55rem', fontSize: '0.76rem', resize: 'vertical' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Zones:
                      </span>
                      {zones.map((z) => {
                        const sel = editEventZones.includes(z.id);
                        const pal = getZonePalette(z.color);
                        return (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() =>
                              setEditEventZones((prev) =>
                                sel ? prev.filter((id) => id !== z.id) : [...prev, z.id]
                              )
                            }
                            className={`zone-select-chip ${sel ? 'selected' : ''}`}
                            style={{ padding: '0.15rem 0.45rem', fontSize: '0.68rem' }}
                          >
                            <span className="zone-pill-dot" style={{ background: pal.hex }} />
                            <span>{formatZoneLabel(z)}</span>
                            {sel && <Check size={10} color="var(--accent-primary)" />}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', paddingTop: '0.15rem' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="btn btn-ghost btn-sm"
                        style={{
                          padding: '0.2rem 0.5rem',
                          fontSize: '0.7rem',
                          color: '#e11d48',
                        }}
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          onClick={() => setEditingEventId(null)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0.2rem 0.6rem', fontSize: '0.7rem' }}
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                    <button
                      id={`edit-event-${ev.id}`}
                      type="button"
                      onClick={() => handleStartEditEvent(ev)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.2rem 0.55rem', fontSize: '0.71rem' }}
                    >
                      <Pencil size={11} />
                      <span>Edit Event</span>
                    </button>
                    <button
                      id={`delete-event-${ev.id}`}
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id)}
                      className="btn btn-ghost btn-sm"
                      style={{
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.71rem',
                        color: '#e11d48',
                      }}
                    >
                      <Trash2 size={12} />
                      <span>Delete Event</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-muted)',
              }}
            >
              Going ({ev.rsvps.length})
            </div>

            {ev.rsvps.length === 0 ? (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                No one has joined yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {ev.rsvps.map((person) => {
                  const knownAcc = state.allAccounts?.find(
                    (a) => a.id === person.user_id
                  );
                  const avColor =
                    person.avatar_color ||
                    knownAcc?.avatar_color ||
                    '#09090b';
                  return (
                    <div
                      key={person.user_id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        fontSize: '0.75rem',
                      }}
                    >
                      <div
                        className="avatar-circle sm"
                        style={{
                          width: '22px',
                          height: '22px',
                          fontSize: '0.62rem',
                          backgroundColor: avColor,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(person.display_name)}
                      </div>
                      <span style={{ fontWeight: 650, color: 'var(--text-primary)' }}>
                        {person.display_name.replace(' (You)', '')}
                      </span>
                      <span
                        style={{
                          color: 'var(--text-muted)',
                          fontFamily: 'var(--font-mono), monospace',
                          fontSize: '0.7rem',
                        }}
                      >
                        @{person.username}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div
        className={`app-shell ${activePage !== 'home' ? 'no-right-rail' : ''} ${
          activeZonePalette ? 'zone-accent-active' : ''
        }`}
        style={
          activeZonePalette
            ? ({
                '--accent-primary': activeZonePalette.hex,
                '--accent-primary-hover': activeZonePalette.hover,
                '--accent-primary-soft': activeZonePalette.soft,
                '--accent-border': activeZonePalette.border,
              } as React.CSSProperties)
            : undefined
        }
      >
        {/* TALL, SKINNY LEFT MENU WITH ICONS (Home, Search, Chat, Notifications, Bookmarks, Profile) */}
        <aside className="left-rail">
          <nav className="nav-menu" aria-label="Primary Navigation">
            <button
              id="nav-home-btn"
              type="button"
              onClick={() => {
                setActivePage('home');
                if (hasNewInFeed) {
                  handleMarkCaughtUp();
                }
              }}
              className={`nav-btn ${activePage === 'home' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <Home size={24} strokeWidth={activePage === 'home' ? 2.5 : 2} />
                {hasNewInFeed && !userPrefs.quietMode && <span className="nav-icon-dot" />}
              </span>
              <span>Home</span>
            </button>

            <button
              id="nav-search-btn"
              type="button"
              onClick={() => setActivePage('search')}
              className={`nav-btn ${activePage === 'search' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <Search size={24} strokeWidth={activePage === 'search' ? 2.5 : 2} />
              </span>
              <span>Search</span>
            </button>

            <button
              id="nav-chat-btn"
              type="button"
              onClick={() => {
                setActivePage('chat');
                const t = chatThreads.find((x) => x.id === selectedThreadId) || chatThreads[0];
                if (t) {
                  const last = t.messages[t.messages.length - 1];
                  markThreadAsRead(t.id, last ? last.created_at : Date.now());
                }
              }}
              className={`nav-btn ${activePage === 'chat' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <MessageCircle size={24} strokeWidth={activePage === 'chat' ? 2.5 : 2} />
                {totalUnreadChats > 0 && !userPrefs.quietMode && (
                  <span className="nav-icon-badge">{totalUnreadChats}</span>
                )}
              </span>
              <span>Chat</span>
            </button>

            <button
              id="nav-notifications-btn"
              type="button"
              onClick={() => setActivePage('notifications')}
              className={`nav-btn ${activePage === 'notifications' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <Bell size={24} strokeWidth={activePage === 'notifications' ? 2.5 : 2} />
                {incomingRequests.length > 0 && !userPrefs.quietMode && (
                  <span className="nav-icon-badge">{incomingRequests.length}</span>
                )}
              </span>
              <span>Notifications</span>
            </button>

            <button
              id="nav-bookmarks-btn"
              type="button"
              onClick={() => setActivePage('bookmarks')}
              className={`nav-btn ${activePage === 'bookmarks' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <Bookmark size={24} strokeWidth={activePage === 'bookmarks' ? 2.5 : 2} />
              </span>
              <span>Bookmarks</span>
            </button>

            <button
              id="nav-profile-btn"
              type="button"
              onClick={() => {
                setViewingProfileUserId(null);
                setActivePage('profile');
              }}
              className={`nav-btn ${activePage === 'profile' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <User size={24} strokeWidth={activePage === 'profile' ? 2.5 : 2} />
              </span>
              <span>Profile</span>
            </button>

            <button
              id="nav-settings-btn"
              type="button"
              onClick={() => setActivePage('settings')}
              className={`nav-btn ${activePage === 'settings' ? 'active' : ''}`}
            >
              <span className="nav-icon-wrap">
                <Settings size={24} strokeWidth={activePage === 'settings' ? 2.5 : 2} />
              </span>
              <span>Settings</span>
            </button>
          </nav>
        </aside>

        {/* CENTER STREAM */}
        <main
          ref={mainStreamRef}
          className={`center-stream ${userPrefs.compactFeed ? 'compact-feed' : ''}`}
        >
          {errorBanner && (
            <div
              style={{
                padding: '0.85rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--zone-rose-bg)',
                color: 'var(--zone-rose-text)',
                fontSize: '0.86rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* PAGE 1: HOME (Main Feed) */}
          {activePage === 'home' && (() => {
            const zoneCount = zones.length;
            const bubbleSize = zoneCount <= 6 ? 50 : zoneCount <= 10 ? 44 : 40;
            const span = zoneCount <= 1 ? 0 : Math.min(Math.PI * 0.92, (zoneCount - 1) * 0.56);
            const step = zoneCount <= 1 ? 0 : span / (zoneCount - 1);
            const r =
              zoneCount <= 1
                ? 74
                : Math.max(74, (bubbleSize + 8) / (2 * Math.sin(step / 2)));

            const getBubblePos = (idx: number) => {
              const angle = zoneCount <= 1 ? 0 : -span / 2 + step * idx;
              return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
            };

            const maxAbsY = zones.reduce((acc, _, idx) => Math.max(acc, Math.abs(getBubblePos(idx).y)), 0);
            const yShift = isZoneOrbOpen && maxAbsY > 44 ? Math.min(maxAbsY - 44, 150) : 0;

            return (
            <>
              {isZoneOrbOpen && (
                <div
                  className="zone-orb-backdrop"
                  onClick={() => setIsZoneOrbOpen(false)}
                  aria-hidden="true"
                />
              )}

              <div
                className="zone-orb-stage"
                role="tablist"
                aria-label="Filter feed by Zone"
              >
                <div className={`zone-orb-anchor ${isZoneOrbOpen ? 'open' : ''}`}>
                  {zones.map((z, idx) => {
                    const isSelected = selectedZoneFilter === z.id;
                    const pal = getZonePalette(z.color);
                    const pos = getBubblePos(idx);
                    const x = isZoneOrbOpen ? pos.x : 0;
                    const y = isZoneOrbOpen ? pos.y + yShift : 0;
                    return (
                      <button
                        key={z.id}
                        id={`filter-zone-${z.slug}`}
                        type="button"
                        onClick={() => {
                          setSelectedZoneFilter(isSelected ? 'all' : z.id);
                          setIsZoneOrbOpen(false);
                        }}
                        className={`zone-orb-bubble ${isSelected ? 'active' : ''}`}
                        title={isSelected ? 'Show all zones' : `Filter by ${z.name}`}
                        style={{
                          width: `${bubbleSize}px`,
                          height: `${bubbleSize}px`,
                          overflow: 'hidden',
                          transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${isZoneOrbOpen ? 1 : 0.25})`,
                          opacity: isZoneOrbOpen ? 1 : 0,
                          pointerEvents: isZoneOrbOpen ? 'auto' : 'none',
                          transitionDelay: isZoneOrbOpen ? `${idx * 28}ms` : '0ms',
                          background: isSelected ? pal.hex : 'var(--bg-surface)',
                          borderColor: isSelected ? pal.hex : pal.border,
                          boxShadow: isSelected ? `0 8px 18px -4px ${pal.border}` : undefined,
                        }}
                      >
                        <span
                          className="zone-pill-dot"
                          style={{
                            width: '7px',
                            height: '7px',
                            background: isSelected ? '#ffffff' : pal.hex,
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            fontSize: zoneCount <= 6 ? '0.6rem' : '0.56rem',
                            fontWeight: 700,
                            lineHeight: 1.08,
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            wordBreak: 'break-word',
                          }}
                        >
                          {formatZoneLabel(z)}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    id="filter-zone-all"
                    type="button"
                    onClick={() => {
                      if (selectedZoneFilter !== 'all') {
                        setSelectedZoneFilter('all');
                      } else {
                        setIsZoneOrbOpen((prev) => !prev);
                      }
                    }}
                    className={`zone-orb-center ${isZoneOrbOpen ? 'open' : ''} ${activeZoneObj ? 'zone-active' : ''}`}
                    title={
                      activeZoneObj
                        ? 'Show all zones'
                        : isZoneOrbOpen
                          ? 'Collapse zones'
                          : 'Expand zones'
                    }
                  >
                    {activeZoneObj ? (
                      <>
                        <span style={{ fontSize: '0.58rem', fontWeight: 600, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Home
                        </span>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.1, textAlign: 'center', maxWidth: '64px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {activeZoneObj.name}
                        </span>
                      </>
                    ) : (
                      <span style={{ fontSize: '0.92rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                        Home
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Post Composer */}
              {isComposerOpen && (
              <section className="composer-card" aria-label="Create a post">
                <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                    <div className="composer-top">
                      <div className="avatar-circle sm" style={{ backgroundColor: currentUser.avatar_color }}>
                        {getInitials(currentUser.display_name)}
                      </div>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <textarea
                        id="post-composer-textarea"
                        className="composer-textarea"
                        placeholder="Write a post..."
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                      />

                      {postImage && (
                        <div style={{ position: 'relative', display: 'inline-block', maxWidth: '240px' }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={postImage}
                            alt="Upload preview"
                            style={{
                              width: '100%',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setPostImage(null)}
                            className="btn btn-secondary btn-sm"
                            style={{ position: 'absolute', top: '6px', right: '6px' }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      )}

                      {postVideo && (
                        <div style={{ position: 'relative', display: 'inline-block', maxWidth: '280px' }}>
                          <video
                            src={postVideo}
                            controls
                            playsInline
                            style={{
                              width: '100%',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-subtle)',
                              background: '#09090b',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setPostVideo(null)}
                            className="btn btn-secondary btn-sm"
                            style={{ position: 'absolute', top: '6px', right: '6px' }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="composer-zone-selector">
                    <div className="composer-zone-label">
                      <span>Who can see this post:</span>
                    </div>
                    <div className="composer-zone-chips">
                      {(() => {
                        const allChecked =
                          zones.length > 0 && zones.every((z) => selectedPostZones.includes(z.id));
                        return (
                          <button
                            id="composer-zone-chip-all"
                            type="button"
                            onClick={() =>
                              setSelectedPostZones(allChecked ? [] : zones.map((z) => z.id))
                            }
                            className={`zone-select-chip ${allChecked ? 'selected' : ''}`}
                          >
                            <span>All</span>
                            {allChecked && <Check size={13} color="var(--accent-primary)" />}
                          </button>
                        );
                      })()}
                      {zones.map((z) => {
                        const isSelected = selectedPostZones.includes(z.id);
                        const pal = getZonePalette(z.color);
                        return (
                          <button
                            key={z.id}
                            id={`composer-zone-chip-${z.slug}`}
                            type="button"
                            onClick={() => toggleComposerZone(z.id)}
                            className={`zone-select-chip ${isSelected ? 'selected' : ''}`}
                          >
                            <span
                              className="zone-pill-dot"
                              style={{ background: pal.hex }}
                            />
                            <span>{formatZoneLabel(z)}</span>
                            {z.is_shared && (
                              <span style={{ fontSize: '0.62rem', fontWeight: 700, opacity: 0.72 }}>
                                Shared
                              </span>
                            )}
                            {isSelected && <Check size={13} color="var(--accent-primary)" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="composer-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        style={{ display: 'none' }}
                      />
                      <button
                        id="composer-add-photo-btn"
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn btn-secondary btn-sm"
                      >
                        <ImageIcon size={15} />
                        <span>Add Photo</span>
                      </button>

                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleVideoUpload}
                        style={{ display: 'none' }}
                      />
                      <button
                        id="composer-add-video-btn"
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="btn btn-secondary btn-sm"
                      >
                        <Video size={15} />
                        <span>Add Video</span>
                      </button>

                      {/* Post Duration / Expiration Selector */}
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.28rem 0.6rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                        }}
                        title="Choose how long this post stays up"
                      >
                        <Clock size={14} color="var(--accent-primary)" />
                        <select
                          id="composer-duration-select"
                          value={postDurationOption}
                          onChange={(e) => setPostDurationOption(e.target.value)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="forever">Keep Forever</option>
                          <option value="24">24 Hours</option>
                          <option value="1">1 Hour</option>
                          <option value="6">6 Hours</option>
                          <option value="168">7 Days</option>
                          <option value="custom">Custom...</option>
                        </select>
                        {postDurationOption === 'custom' && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <input
                              type="number"
                              min="1"
                              max="8760"
                              value={customDurationHours}
                              onChange={(e) => setCustomDurationHours(e.target.value)}
                              style={{
                                width: '48px',
                                padding: '0.1rem 0.3rem',
                                borderRadius: '6px',
                                border: '1px solid var(--border-strong)',
                                background: '#ffffff',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                              }}
                            />
                            <span>hrs</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => setIsComposerOpen(false)}
                        className="btn btn-ghost btn-sm"
                      >
                        Cancel
                      </button>
                      <button
                        id="composer-publish-btn"
                        type="submit"
                        disabled={isSubmitting || (!postText.trim() && !postImage && !postVideo)}
                        className="btn btn-primary"
                      >
                        <Send size={15} />
                        <span>Post</span>
                      </button>
                    </div>
                  </div>
                </form>
              </section>
              )}

              {unreadPosts.map((p) => renderPostCard(p))}

              <div id="caught-up-boundary" className="caught-up-divider">
                <div className="caught-up-icon">
                  <CheckCircle2 size={22} />
                </div>
                <h2 className="caught-up-title">You&apos;re all caught up</h2>
                {unreadPosts.length > 0 && (
                  <button
                    id="mark-caught-up-btn"
                    type="button"
                    onClick={handleMarkCaughtUp}
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '0.25rem' }}
                  >
                    <Check size={14} />
                    <span>Mark as read</span>
                  </button>
                )}
              </div>

              {earlierPosts.map((p) => renderPostCard(p))}
            </>
            );
          })()}

          {/* PAGE 2: SEARCH (Search for users to add, ranked by most mutual friends first) */}
          {activePage === 'search' && (
            <>
              <section className="stream-header-card">
                <h1 className="stream-h1">Search</h1>
                <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <input
                    id="user-search-input"
                    className="input-field"
                    placeholder={
                      searchTab === 'people'
                        ? 'Search by username or name...'
                        : searchTab === 'posts'
                          ? 'Search posts by text or author...'
                          : searchTab === 'events'
                            ? 'Search planned events by title, location, or description...'
                            : 'Search chat messages...'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="zone-filter-tabs" style={{ marginTop: '0.55rem' }}>
                  {(['people', 'posts', 'events', 'messages'] as const).map((tab) => (
                    <button
                      key={tab}
                      id={`search-tab-${tab}`}
                      type="button"
                      onClick={() => setSearchTab(tab)}
                      className={`zone-tab ${searchTab === tab ? 'active' : ''}`}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </section>

              {searchTab === 'people' && (
                <>
                  {pendingInviteUsername && pendingInviteUsername !== currentUser.username && (
                    <section
                      className="matrix-card"
                      style={{ borderColor: 'var(--accent-primary)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}
                    >
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                        You were invited by <strong>@{pendingInviteUsername}</strong>
                      </div>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/follows', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'follow', username: pendingInviteUsername }),
                            }).then(async (r) => {
                              if (r.ok) setState(await r.json());
                            });
                            setPendingInviteUsername(null);
                          }}
                          className="btn btn-primary btn-sm"
                        >
                          Connect with @{pendingInviteUsername}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingInviteUsername(null)}
                          className="btn btn-ghost btn-sm"
                        >
                          Dismiss
                        </button>
                      </div>
                    </section>
                  )}

                  <section className="matrix-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: '210px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Invite a Friend</h2>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          Share your personal invite link or QR code so friends can connect with you as soon as they join.
                        </p>
                        <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                          <button
                            id="copy-invite-link-btn"
                            type="button"
                            onClick={() => {
                              const url =
                                typeof window !== 'undefined'
                                  ? `${window.location.origin}/?invite=${currentUser.username}`
                                  : `/?invite=${currentUser.username}`;
                              navigator.clipboard?.writeText(url);
                              setInviteCopied(true);
                              window.setTimeout(() => setInviteCopied(false), 2200);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            <Copy size={13} />
                            <span>{inviteCopied ? 'Copied Invite Link' : 'Copy Invite Link'}</span>
                          </button>
                        </div>
                      </div>
                      <div
                        style={{
                          padding: '0.5rem',
                          borderRadius: '12px',
                          background: '#ffffff',
                          border: '1px solid var(--border-subtle)',
                          flexShrink: 0,
                        }}
                      >
                        <QRCodeSVG
                          value={
                            typeof window !== 'undefined'
                              ? `${window.location.origin}/?invite=${currentUser.username}`
                              : `https://zoned.app/?invite=${currentUser.username}`
                          }
                          size={76}
                        />
                      </div>
                    </div>
                  </section>

                  <section className="matrix-card">
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      Suggested People ({matchingCandidates.length})
                    </h2>

                    {matchingCandidates.length === 0 ? (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        No matching users found.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        {matchingCandidates.map((candidate) => (
                          <div key={candidate.id} className="mutual-row">
                            <div
                              onClick={() => openUserProfile(candidate.id)}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
                              title={`View ${candidate.display_name}'s profile`}
                            >
                              <div className="avatar-circle sm" style={{ backgroundColor: candidate.avatar_color }}>
                                {getInitials(candidate.display_name)}
                              </div>
                              <div>
                                <div style={{ fontWeight: 650, fontSize: '0.94rem' }}>
                                  {candidate.display_name}{' '}
                                  <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
                                    @{candidate.username}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                                  {candidate.mutualFriendsCount > 0 ? (
                                    <strong style={{ color: 'var(--text-primary)' }}>
                                      {candidate.mutualFriendsCount} mutual{' '}
                                      {candidate.mutualFriendsCount === 1 ? 'friend' : 'friends'}
                                    </strong>
                                  ) : (
                                    <span>0 mutual friends</span>
                                  )}
                                  {candidate.mutualFriendNames.length > 0 && (
                                    <span> ({candidate.mutualFriendNames.join(', ')})</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div>
                              {candidate.connectionStatus === 'outgoing' ? (
                                <span
                                  style={{
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    padding: '0.35rem 0.75rem',
                                    borderRadius: 'var(--radius-sm)',
                                    background: 'var(--bg-elevated)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  Requested
                                </span>
                              ) : candidate.connectionStatus === 'incoming' ? (
                                <button
                                  type="button"
                                  onClick={() => handleFollowUser(candidate.id)}
                                  className="btn btn-primary btn-sm"
                                >
                                  Accept Request
                                </button>
                              ) : (
                                <button
                                  id={`search-add-${candidate.username}`}
                                  type="button"
                                  onClick={() => handleFollowUser(candidate.id)}
                                  className="btn btn-primary btn-sm"
                                >
                                  <UserPlus size={14} />
                                  <span>Add</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {searchTab === 'posts' && (() => {
                const q = searchQuery.trim().toLowerCase();
                const matchedPosts = allPosts.filter(
                  (p) =>
                    !q ||
                    p.content.toLowerCase().includes(q) ||
                    p.author_display_name.toLowerCase().includes(q) ||
                    p.author_username.toLowerCase().includes(q)
                );
                return matchedPosts.length === 0 ? (
                  <section className="matrix-card">
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      No matching posts found.
                    </p>
                  </section>
                ) : (
                  matchedPosts.map((p) => renderPostCard(p))
                );
              })()}

              {searchTab === 'events' && (() => {
                const q = searchQuery.trim().toLowerCase();
                const matchedEvents = allEvents.filter(
                  (ev) =>
                    !q ||
                    ev.title.toLowerCase().includes(q) ||
                    ev.location.toLowerCase().includes(q) ||
                    (ev.description || '').toLowerCase().includes(q) ||
                    ev.creator_username.toLowerCase().includes(q)
                );
                return (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      Matching Events ({matchedEvents.length})
                    </h2>
                    {matchedEvents.length === 0 ? (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        No matching events found.
                      </p>
                    ) : (
                      matchedEvents.map(renderEventCard)
                    )}
                  </section>
                );
              })()}

              {searchTab === 'messages' && (() => {
                const q = searchQuery.trim().toLowerCase();
                const matchedMsgs: Array<{
                  threadId: string;
                  threadName: string;
                  msg: ChatThreadItem['messages'][number];
                }> = [];
                for (const t of chatThreads) {
                  for (const m of t.messages) {
                    if (
                      !q ||
                      m.content.toLowerCase().includes(q) ||
                      m.sender_display_name.toLowerCase().includes(q) ||
                      t.name.toLowerCase().includes(q)
                    ) {
                      matchedMsgs.push({ threadId: t.id, threadName: t.name, msg: m });
                    }
                  }
                }
                return (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      Matching Messages ({matchedMsgs.length})
                    </h2>
                    {matchedMsgs.length === 0 ? (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        No matching chat messages found.
                      </p>
                    ) : (
                      matchedMsgs.slice(0, 30).map(({ threadId, threadName, msg }) => (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => {
                            setSelectedThreadId(threadId);
                            setActivePage('chat');
                          }}
                          className="mutual-row"
                          style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {msg.sender_display_name} · <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{threadName}</span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                              {msg.content || '(Attachment)'}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                            Open
                          </span>
                        </button>
                      ))
                    )}
                  </section>
                );
              })()}
            </>
          )}

          {/* PAGE 3: FUNCTIONING CHAT */}
          {activePage === 'chat' && (
            <>
              <section className="stream-header-card">
                <div className="stream-title-row">
                  <div>
                    <h1 className="stream-h1">Chat</h1>
                    <p className="stream-subtitle">Direct messages and group chats with your mutuals.</p>
                  </div>
                  <button
                    id="new-group-chat-btn"
                    type="button"
                    onClick={() => setShowNewGroupForm((v) => !v)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Plus size={14} />
                    <span>New Group Chat</span>
                  </button>
                </div>

                {showNewGroupForm && (
                  <form
                    onSubmit={handleCreateGroupChat}
                    className="anim-pop-in"
                    style={{
                      paddingTop: '0.85rem',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.7rem',
                    }}
                  >
                    <input
                      id="new-group-name-input"
                      className="input-field"
                      placeholder="Group chat name (e.g. Weekend Cabin Crew)"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      required
                    />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 650,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Invite everyone in a Zone with one click:
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {zones.map((z) => {
                          const zoneMutualIds = mutuals
                            .filter((m) => z.memberIds.includes(m.id))
                            .map((m) => m.id);
                          const allInGroup =
                            zoneMutualIds.length > 0 &&
                            zoneMutualIds.every((id) => newGroupMembers.includes(id));
                          const pal = getZonePalette(z.color);
                          return (
                            <button
                              key={z.id}
                              id={`invite-zone-${z.slug}`}
                              type="button"
                              disabled={zoneMutualIds.length === 0}
                              onClick={() => {
                                if (zoneMutualIds.length === 0) return;
                                setNewGroupMembers((prev) =>
                                  allInGroup
                                    ? prev.filter((id) => !zoneMutualIds.includes(id))
                                    : Array.from(new Set([...prev, ...zoneMutualIds]))
                                );
                              }}
                              className="zone-select-chip"
                              style={{
                                padding: '0.28rem 0.72rem',
                                fontSize: '0.76rem',
                                background: allInGroup ? pal.hex : pal.soft,
                                color: allInGroup ? '#ffffff' : pal.hex,
                                borderColor: allInGroup ? pal.hex : pal.border,
                                opacity: zoneMutualIds.length === 0 ? 0.5 : 1,
                              }}
                              title={
                                zoneMutualIds.length === 0
                                  ? `No connections assigned to ${z.name}`
                                  : `Invite all ${zoneMutualIds.length} people in ${z.name}`
                              }
                            >
                              <span
                                className="zone-pill-dot"
                                style={{ background: allInGroup ? '#ffffff' : pal.hex }}
                              />
                              <span>
                                {allInGroup ? 'Invited' : 'Invite'} all {formatZoneLabel(z)} ({zoneMutualIds.length})
                              </span>
                              {allInGroup ? (
                                <Check size={12} color="#ffffff" />
                              ) : (
                                <Plus size={12} color={pal.hex} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 650,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        People ({newGroupMembers.length} selected):
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {mutuals.map((m) => {
                          const sel = newGroupMembers.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                setNewGroupMembers((prev) =>
                                  sel ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                                )
                              }
                              className={`zone-select-chip ${sel ? 'selected' : ''}`}
                              style={{ padding: '0.25rem 0.65rem', fontSize: '0.76rem' }}
                            >
                              <span>{m.display_name}</span>
                              {sel && <Check size={12} color="var(--accent-primary)" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setShowNewGroupForm(false)}
                        className="btn btn-ghost btn-sm"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm">
                        Create Group
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <section className="chat-layout">
                {/* Left Thread List */}
                <div className="chat-sidebar">
                  <div className="chat-sidebar-header">
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Conversations ({chatThreads.length})
                    </span>
                  </div>
                  <div className="chat-thread-list">
                    {chatThreads.map((t) => {
                      const isSelected = activeThread?.id === t.id;
                      const lastMsg = t.messages[t.messages.length - 1];
                      const threadUnread = getThreadUnreadCount(t);
                      return (
                        <button
                          key={t.id}
                          id={`chat-thread-${t.id}`}
                          type="button"
                          onClick={() => {
                            setSelectedThreadId(t.id);
                            setShowGroupManage(false);
                            markThreadAsRead(t.id, lastMsg ? lastMsg.created_at : Date.now());
                          }}
                          className={`chat-thread-btn ${isSelected ? 'active' : ''}`}
                        >
                          <div className="avatar-circle sm" style={{ backgroundColor: t.avatarColor }}>
                            {getInitials(t.name)}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.35rem',
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: 650,
                                  fontSize: '0.88rem',
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {t.name}
                              </span>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                                {threadUnread > 0 && (
                                  <span
                                    style={{
                                      minWidth: '18px',
                                      height: '18px',
                                      padding: '0 5px',
                                      borderRadius: '999px',
                                      background: '#ef4444',
                                      color: '#ffffff',
                                      fontSize: '0.66rem',
                                      fontWeight: 700,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    {threadUnread}
                                  </span>
                                )}
                                {t.isGroup && (
                                  <span
                                    style={{
                                      fontSize: '0.66rem',
                                      padding: '0.08rem 0.4rem',
                                    borderRadius: 'var(--radius-pill)',
                                    background: 'var(--bg-elevated)',
                                    color: 'var(--text-secondary)',
                                    fontWeight: 600,
                                  }}
                                >
                                  Group
                                </span>
                              )}
                              </div>
                            </div>
                            <div
                              style={{
                                fontSize: '0.76rem',
                                color: 'var(--text-secondary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                marginTop: '0.12rem',
                              }}
                            >
                              {lastMsg
                                ? lastMsg.content ||
                                  (lastMsg.video_url ? 'Video' : lastMsg.gif_url ? 'GIF' : lastMsg.image_url ? 'Photo' : '')
                                : 'No messages yet'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Conversation Window */}
                {activeThread ? (
                  <div className="chat-window">
                    <div className="chat-window-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.65rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.7rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                          <div className="avatar-circle sm" style={{ backgroundColor: activeThread.avatarColor }}>
                            {getInitials(activeThread.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{activeThread.name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {activeThread.isGroup
                                ? activeThread.participants.map((p) => `@${p.username}`).join(', ')
                                : activeThread.handle}
                            </div>
                          </div>
                        </div>
                        {activeThread.isGroup && (
                          <button
                            type="button"
                            onClick={() => {
                              setGroupRenameInput(activeThread.name);
                              setShowGroupManage((v) => !v);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            {showGroupManage ? 'Done' : 'Manage'}
                          </button>
                        )}
                      </div>

                      {activeThread.isGroup && showGroupManage && (
                        <div
                          className="anim-slide-in"
                          style={{
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.65rem',
                          }}
                        >
                          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                            <input
                              className="input-field"
                              value={groupRenameInput}
                              onChange={(e) => setGroupRenameInput(e.target.value)}
                              placeholder="Group name..."
                              style={{ flex: 1, padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameGroup(activeThread.id)}
                              className="btn btn-primary btn-sm"
                            >
                              Rename
                            </button>
                          </div>

                          {(() => {
                            const participantIds = new Set(activeThread.participants.map((p) => p.id));
                            const addable = mutuals.filter((m) => !participantIds.has(m.id));
                            if (addable.length === 0) return null;
                            return (
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                  Add mutual:
                                </span>
                                {addable.map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => handleAddGroupMember(activeThread.id, m.id)}
                                    className="zone-select-chip"
                                    style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                                  >
                                    <Plus size={11} />
                                    <span>{m.display_name}</span>
                                  </button>
                                ))}
                              </div>
                            );
                          })()}

                          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => handleLeaveGroup(activeThread.id)}
                              className="btn btn-ghost btn-sm"
                              style={{ color: '#e11d48', fontSize: '0.76rem' }}
                            >
                              <LogOut size={13} />
                              <span>Leave Group</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="chat-messages-scroll">
                      {activeThread.messages.map((m, mIdx) => {
                        const isMine = m.sender_id === currentUser.id;
                        const mReactions = m.reactions || [];
                        const reactionGroups = Array.from(new Set(mReactions.map((r) => r.emoji)));
                        const isPickerOpen = openEmojiPickerMessageId === m.id;
                        const hasMedia = Boolean(m.image_url || m.video_url || m.gif_url);
                        return (
                          <div key={m.id} className={`chat-bubble-row anim-slide-in ${isMine ? 'mine' : 'theirs'}`}>
                            {!isMine && (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  color: 'var(--text-muted)',
                                  paddingLeft: '0.25rem',
                                }}
                              >
                                {m.sender_display_name} (@{m.sender_username})
                              </span>
                            )}
                            <div className="chat-bubble-wrap">
                              {hasMedia && (
                                <div className="chat-media">
                                  {/* eslint-disable @next/next/no-img-element */}
                                  {m.gif_url && <img src={m.gif_url} alt="GIF" />}
                                  {m.image_url && (
                                    <img
                                      src={m.image_url}
                                      alt="Shared photo"
                                      onClick={() => setLightboxUrl(m.image_url!)}
                                      style={{ cursor: 'zoom-in' }}
                                    />
                                  )}
                                  {/* eslint-enable @next/next/no-img-element */}
                                  {m.video_url && <video src={m.video_url} controls playsInline />}
                                </div>
                              )}
                              {m.content && <div className="chat-bubble">{m.content}</div>}

                              <div className="chat-react-trigger">
                                <button
                                  type="button"
                                  className={`chat-react-btn ${isPickerOpen ? 'open' : ''}`}
                                  title="React"
                                  onClick={() => setOpenEmojiPickerMessageId(isPickerOpen ? null : m.id)}
                                >
                                  <Smile size={14} />
                                </button>
                              </div>

                              {isPickerOpen && (
                                <div
                                  className={`chat-emoji-picker anim-emoji-bubble ${isMine ? 'mine' : 'theirs'} ${mIdx === 0 ? 'below' : ''}`}
                                >
                                  {CHAT_REACTION_EMOJIS.map((emoji) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => handleToggleMessageReaction(m.id, emoji)}
                                      className={mReactions.some((r) => r.emoji === emoji && r.user_id === currentUser.id) ? 'active' : ''}
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            {reactionGroups.length > 0 && (
                              <div className="chat-reaction-row">
                                {reactionGroups.map((emoji) => {
                                  const matching = mReactions.filter((r) => r.emoji === emoji);
                                  const mine = matching.some((r) => r.user_id === currentUser.id);
                                  return (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => handleToggleMessageReaction(m.id, emoji)}
                                      className={`reaction-btn ${mine ? 'active' : ''}`}
                                      style={{ padding: '0.08rem 0.42rem', fontSize: '0.72rem' }}
                                      title={matching.map((r) => r.display_name).join(', ')}
                                    >
                                      <span>{emoji}</span>
                                      {matching.length > 1 && <span>{matching.length}</span>}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', padding: '0 0.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span>{formatTimeAgo(m.created_at)}</span>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(m.id)}
                                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-muted)', display: 'inline-flex' }}
                                  title="Delete message"
                                >
                                  <Trash2 size={10} />
                                </button>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {(chatAttachment || chatGifPickerOpen) && (
                      <div className="chat-attachment-tray">
                        {chatAttachment && (
                          <div className="chat-attachment-preview">
                            {chatAttachment.kind === 'video' ? (
                              <video src={chatAttachment.url} muted playsInline />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={chatAttachment.url} alt="Attachment preview" />
                            )}
                            <button
                              type="button"
                              onClick={() => setChatAttachment(null)}
                              title="Remove attachment"
                              aria-label="Remove attachment"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        )}
                        {chatGifPickerOpen && (
                          <div className="chat-gif-grid">
                            {PRESET_GIFS.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                title={g.label}
                                onClick={() => {
                                  setChatAttachment({ kind: 'gif', url: g.url });
                                  setChatGifPickerOpen(false);
                                }}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={g.url} alt={g.label} />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleSendChatMessage} className="chat-composer-bar">
                      <label className="btn btn-ghost btn-sm chat-tool-btn" title="Send a photo or video">
                        <ImageIcon size={16} />
                        <input
                          id="chat-media-input"
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleChatFileUpload}
                          style={{ display: 'none' }}
                        />
                      </label>
                      <button
                        type="button"
                        className={`btn btn-sm chat-tool-btn ${chatGifPickerOpen ? 'btn-secondary' : 'btn-ghost'}`}
                        onClick={() => setChatGifPickerOpen((v) => !v)}
                        title="Send a GIF"
                        style={{ fontWeight: 800, fontSize: '0.7rem' }}
                      >
                        GIF
                      </button>
                      <input
                        id="chat-message-input"
                        className="input-field"
                        placeholder={`Message ${activeThread.name}...`}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                      />
                      <button
                        id="chat-send-btn"
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={!chatInput.trim() && !chatAttachment}
                      >
                        <Send size={14} />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                ) : (
                  <div style={{ padding: '2rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                    Select a conversation to start chatting.
                  </div>
                )}
              </section>
            </>
          )}

          {/* PAGE 4: NOTIFICATIONS */}
          {activePage === 'notifications' && (
            <>
              <section className="stream-header-card">
                <div className="stream-title-row">
                  <h1 className="stream-h1">Notifications</h1>
                  <button
                    id="notifications-mark-all-read-btn"
                    type="button"
                    onClick={handleMarkCaughtUp}
                    className="btn btn-secondary btn-sm"
                    title="Mark all feed and notification activity as read"
                  >
                    <Check size={13} />
                    <span>Mark all read</span>
                  </button>
                </div>
              </section>

              {incomingRequests.length > 0 && (
                <section className="matrix-card" style={{ borderColor: 'var(--accent-primary)' }}>
                  <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Connection Requests</h2>
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="mutual-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div className="avatar-circle sm" style={{ backgroundColor: req.avatar_color }}>
                          {getInitials(req.display_name)}
                        </div>
                        <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>
                          @{req.username} wants to connect
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          id={`notif-accept-${req.username}`}
                          type="button"
                          onClick={() => handleFollowUser(req.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Accept
                        </button>
                        <button
                          id={`notif-decline-${req.username}`}
                          type="button"
                          onClick={() => handleDeclineRequest(req.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              )}

              <section className="matrix-card">
                <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Recent Activity</h2>
                {(() => {
                  const mutedZoneSet = new Set(state.mutedZoneIds || []);
                  const activityItems: Array<{
                    id: string;
                    avatarColor: string;
                    initials: string;
                    text: React.ReactNode;
                    subtext: string;
                    createdAt: number;
                    isUnread: boolean;
                    onClick: () => void;
                  }> = [];

                  if (notifSettings.commentsAndReplies) {
                    for (const p of allPosts) {
                      for (const c of p.comments || []) {
                        if (c.author_id === currentUser.id) continue;
                        if (p.author_id !== currentUser.id && !p.comments.some((mc) => mc.author_id === currentUser.id)) continue;
                        activityItems.push({
                          id: `cmt_${c.id}`,
                          avatarColor: c.author_avatar_color,
                          initials: getInitials(c.author_display_name),
                          text: (
                            <>
                              <strong>@{c.author_username}</strong> commented: &ldquo;{c.content ? c.content.slice(0, 60) : 'Media'}&rdquo;
                            </>
                          ),
                          subtext: `${formatTimeAgo(c.created_at)} · View post`,
                          createdAt: c.created_at,
                          isUnread: c.created_at > currentUser.last_seen_post_at,
                          onClick: () => {
                            setSelectedZoneFilter(p.viewerZoneIds[0] || 'all');
                            setActivePage('home');
                          },
                        });
                      }
                    }
                  }

                  if (notifSettings.reactions) {
                    for (const p of myOwnPosts) {
                      for (const r of p.reactions || []) {
                        if (r.user_id === currentUser.id) continue;
                        const reactor = mutuals.find((m) => m.id === r.user_id);
                        activityItems.push({
                          id: `react_${p.id}_${r.user_id}_${r.emoji}`,
                          avatarColor: reactor?.avatar_color || '#D95D39',
                          initials: getInitials(r.display_name || r.username),
                          text: (
                            <>
                              <strong>@{r.username}</strong> reacted {r.emoji} to your post
                            </>
                          ),
                          subtext: `${formatTimeAgo(p.created_at)} · View in Home`,
                          createdAt: p.created_at,
                          isUnread: p.created_at > currentUser.last_seen_post_at,
                          onClick: () => {
                            setSelectedZoneFilter('all');
                            setActivePage('home');
                          },
                        });
                      }
                    }
                  }

                  if (notifSettings.zoneEvents) {
                    for (const ev of allEvents) {
                      if (ev.isOwnEvent) continue;
                      const zoneBadge = ev.viewerZoneBadges[0];
                      if (zoneBadge && mutedZoneSet.has(zoneBadge.id)) continue;
                      activityItems.push({
                        id: `ev_${ev.id}`,
                        avatarColor: ev.creator_avatar_color,
                        initials: getInitials(ev.creator_display_name),
                        text: (
                          <>
                            <strong>@{ev.creator_username}</strong> planned <strong>{ev.title}</strong> ({ev.event_date})
                          </>
                        ),
                        subtext: `${formatTimeAgo(ev.created_at)}${zoneBadge ? ` · ${zoneBadge.name}` : ''}`,
                        createdAt: ev.created_at,
                        isUnread: ev.created_at > currentUser.last_seen_post_at,
                        onClick: () => {
                          setSelectedZoneFilter(zoneBadge ? zoneBadge.id : 'all');
                          setExpandedEventIds((prev) => ({ ...prev, [ev.id]: true }));
                          setActivePage('home');
                        },
                      });
                    }
                  }

                  for (const p of allPosts) {
                    if (p.isOwnPost) continue;
                    const unmutedZone = p.viewerZoneBadges.find((b) => !mutedZoneSet.has(b.id));
                    if (p.viewerZoneBadges.length > 0 && !unmutedZone) continue;
                    activityItems.push({
                      id: `post_${p.id}`,
                      avatarColor: p.author_avatar_color,
                      initials: getInitials(p.author_display_name),
                      text: (
                        <>
                          <strong>@{p.author_username}</strong> posted{unmutedZone ? ` in ${unmutedZone.name}` : ''}
                        </>
                      ),
                      subtext: `${formatTimeAgo(p.created_at)} · View in Feed`,
                      createdAt: p.created_at,
                      isUnread: p.created_at > currentUser.last_seen_post_at,
                      onClick: () => {
                        setSelectedZoneFilter(unmutedZone ? unmutedZone.id : 'all');
                        setActivePage('home');
                      },
                    });
                  }

                  activityItems.sort((a, b) => b.createdAt - a.createdAt);
                  const shownItems = activityItems.slice(0, 15);

                  if (shownItems.length === 0) {
                    return (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        No recent activity yet.
                      </p>
                    );
                  }

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {shownItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onClick}
                          className="mutual-row"
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            cursor: 'pointer',
                            borderColor: item.isUnread ? 'var(--accent-primary)' : undefined,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div className="avatar-circle sm" style={{ backgroundColor: item.avatarColor }}>
                              {item.initials}
                            </div>
                            <div>
                              <div style={{ fontSize: '0.9rem' }}>{item.text}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {item.subtext}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </section>
            </>
          )}

          {/* PAGE 5: PROFILE */}
          {activePage === 'profile' && (() => {
            const viewedMutual = viewingProfileUserId
              ? mutuals.find((m) => m.id === viewingProfileUserId) || null
              : null;

            if (viewedMutual) {
              const theirPosts = (state.posts || []).filter((p) => p.author_id === viewedMutual.id);
              const theirZones = zones.filter((z) => viewedMutual.zoneIds.includes(z.id));
              const isMuted = (state.mutedUserIds || []).includes(viewedMutual.id);

              return (
                <>
                  <section className="matrix-card" style={{ padding: '1.5rem' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (navIndexRef.current > 0) {
                            window.history.back();
                          } else {
                            setViewingProfileUserId(null);
                          }
                        }}
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <ChevronLeft size={14} />
                        <span>Back</span>
                      </button>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
                        <div
                          className="avatar-circle lg"
                          style={{ backgroundColor: viewedMutual.avatar_color, overflow: 'hidden' }}
                        >
                          {getInitials(viewedMutual.display_name)}
                        </div>
                        <div>
                          <h1 className="stream-h1">{viewedMutual.display_name}</h1>
                          <div
                            style={{
                              fontFamily: 'var(--font-mono), monospace',
                              fontSize: '0.88rem',
                              color: 'var(--text-muted)',
                            }}
                          >
                            @{viewedMutual.username}
                          </div>
                          {viewedMutual.bio && (
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.45rem' }}>
                              {viewedMutual.bio}
                            </p>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openDmWithUser(viewedMutual.id)}
                          className="btn btn-primary btn-sm"
                        >
                          <MessageCircle size={14} />
                          <span>Message</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleMuteUser(viewedMutual.id)}
                          className="btn btn-secondary btn-sm"
                          style={isMuted ? { color: 'var(--zone-amber-text)' } : undefined}
                        >
                          {isMuted ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await handleRemoveMutual(viewedMutual.id);
                            setViewingProfileUserId(null);
                          }}
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--zone-rose-text)' }}
                        >
                          <UserMinus size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1.5rem',
                        marginTop: '1.15rem',
                        paddingTop: '1rem',
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: '0.85rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>{theirPosts.length}</strong>{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>Posts</span>
                      </div>
                      <div>
                        <strong>{theirZones.length}</strong>{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>Zones</span>
                      </div>
                      <span
                        style={{
                          marginLeft: 'auto',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          color: 'var(--text-muted)',
                        }}
                      >
                        Mutual Connection
                      </span>
                    </div>

                    {theirZones.length > 0 && (
                      <div
                        style={{
                          marginTop: '0.9rem',
                          paddingTop: '0.9rem',
                          borderTop: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          In your zones:
                        </span>
                        {theirZones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => {
                              setSelectedZoneFilter(z.id);
                              setViewingProfileUserId(null);
                              setActivePage('home');
                            }}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                          >
                            {renderZoneBadge(z)}
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  <div
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--text-muted)',
                      padding: '0.25rem 0.25rem 0',
                    }}
                  >
                    {viewedMutual.display_name}&apos;s Posts ({theirPosts.length})
                  </div>

                  {theirPosts.length === 0 ? (
                    <section className="matrix-card">
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        {isMuted
                          ? `You have muted @${viewedMutual.username}. Unmute them to see their posts.`
                          : `${viewedMutual.display_name} hasn't posted anything visible to you yet.`}
                      </p>
                    </section>
                  ) : (
                    theirPosts.map((p) => renderPostCard(p))
                  )}
                </>
              );
            }

            const viewedOther = viewingProfileUserId
              ? otherUsers.find((u) => u.id === viewingProfileUserId) || null
              : null;
            const viewedIncoming =
              !viewedOther && viewingProfileUserId
                ? incomingRequests.find((u) => u.id === viewingProfileUserId) || null
                : null;

            if (viewedOther || viewedIncoming) {
              const target = (viewedOther || viewedIncoming)!;
              const connStatus = viewedOther ? viewedOther.connectionStatus : 'incoming';
              const mutualFriendsCount = viewedOther ? viewedOther.mutualFriendsCount : 0;
              return (
                <section className="matrix-card" style={{ padding: '1.5rem' }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (navIndexRef.current > 0) {
                          window.history.back();
                        } else {
                          setViewingProfileUserId(null);
                        }
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <ChevronLeft size={14} />
                      <span>Back</span>
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
                      <div
                        className="avatar-circle lg"
                        style={{ backgroundColor: target.avatar_color, overflow: 'hidden' }}
                      >
                        {getInitials(target.display_name)}
                      </div>
                      <div>
                        <h1 className="stream-h1">{target.display_name}</h1>
                        <div
                          style={{
                            fontFamily: 'var(--font-mono), monospace',
                            fontSize: '0.88rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          @{target.username}
                        </div>
                        {target.bio && (
                          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.45rem' }}>
                            {target.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      {connStatus === 'outgoing' ? (
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            padding: '0.35rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-elevated)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          Requested
                        </span>
                      ) : connStatus === 'incoming' ? (
                        <button
                          type="button"
                          onClick={() => handleFollowUser(target.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Accept Request
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleFollowUser(target.id)}
                          className="btn btn-primary btn-sm"
                        >
                          <UserPlus size={14} />
                          <span>Add Mutual</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: '1.15rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid var(--border-subtle)',
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {mutualFriendsCount > 0
                      ? `${mutualFriendsCount} mutual ${mutualFriendsCount === 1 ? 'friend' : 'friends'} in common`
                      : 'Not connected as mutuals yet — add each other to see posts & zones.'}
                  </div>
                </section>
              );
            }

            const handleOpenProfileEditor = () => {
              setEditDisplayName(currentUser.display_name.replace(' (You)', ''));
              setEditBio(currentUser.bio || '');
              setEditAvatarColor(currentUser.avatar_color || '#D95D39');
              setEditAvatarUrl(currentUser.avatar_url || null);
              setProfileSaveMsg(null);
              setIsEditingProfile(true);
              setShowSettingsMenu(false);
            };

            const handleSaveProfile = async (e: React.FormEvent) => {
              e.preventDefault();
              const res = await fetch('/api/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'update_profile',
                  displayName: editDisplayName,
                  bio: editBio,
                  avatarColor: editAvatarColor,
                  avatarUrl: editAvatarUrl,
                }),
              });
              if (res.ok) {
                const next = await res.json();
                setState(next);
                setIsEditingProfile(false);
                setProfileSaveMsg('Profile updated');
              }
            };

            const handleProfileAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') setEditAvatarUrl(reader.result);
              };
              reader.readAsDataURL(file);
              e.target.value = '';
            };

            return (
            <>
              <section className="matrix-card" style={{ padding: '1.75rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
                    <div
                      className="avatar-circle lg"
                      style={{ backgroundColor: currentUser.avatar_color, overflow: 'hidden' }}
                    >
                      {currentUser.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={currentUser.avatar_url}
                          alt={currentUser.display_name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        getInitials(currentUser.display_name)
                      )}
                    </div>
                    <div>
                      <h1 className="stream-h1">{currentUser.display_name.replace(' (You)', '')}</h1>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono), monospace',
                          fontSize: '0.88rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        @{currentUser.username}
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.45rem' }}>
                        {currentUser.bio}
                      </p>
                    </div>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <button
                      id="profile-settings-wheel-btn"
                      type="button"
                      onClick={() => setShowSettingsMenu((v) => !v)}
                      className="btn btn-ghost btn-sm"
                      title="Profile Settings"
                      style={{ padding: '0.45rem', borderRadius: '50%' }}
                    >
                      <Settings size={20} />
                    </button>

                    {showSettingsMenu && (
                      <div
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: '2.4rem',
                          minWidth: '185px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          boxShadow: 'var(--shadow-float)',
                          padding: '0.35rem',
                          zIndex: 50,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.2rem',
                        }}
                      >
                        <button
                          id="profile-edit-btn"
                          type="button"
                          onClick={handleOpenProfileEditor}
                          className="btn btn-ghost btn-sm"
                          style={{
                            width: '100%',
                            justifyContent: 'flex-start',
                          }}
                        >
                          <Pencil size={14} />
                          <span>Edit Profile</span>
                        </button>
                        <button
                          id="settings-logout-btn"
                          type="button"
                          onClick={handleLogout}
                          className="btn btn-ghost btn-sm"
                          style={{
                            width: '100%',
                            justifyContent: 'flex-start',
                            color: 'var(--zone-rose-text)',
                          }}
                        >
                          <LogOut size={14} />
                          <span>Log Out</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isEditingProfile && (
                  <form
                    onSubmit={handleSaveProfile}
                    style={{
                      marginTop: '1.1rem',
                      paddingTop: '1.1rem',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem',
                    }}
                  >
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Edit Profile
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
                      <div
                        className="avatar-circle md"
                        style={{ backgroundColor: editAvatarColor, overflow: 'hidden' }}
                      >
                        {editAvatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={editAvatarUrl}
                            alt="Preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          getInitials(editDisplayName || currentUser.display_name)
                        )}
                      </div>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <Camera size={14} />
                        <span>Change Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfileAvatarFile}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {editAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setEditAvatarUrl(null)}
                          className="btn btn-ghost btn-sm"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Display Name
                      </label>
                      <input
                        id="profile-edit-displayname"
                        className="input-field"
                        value={editDisplayName}
                        onChange={(e) => setEditDisplayName(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Bio
                      </label>
                      <textarea
                        id="profile-edit-bio"
                        className="composer-textarea"
                        rows={2}
                        value={editBio}
                        onChange={(e) => setEditBio(e.target.value)}
                        placeholder="Tell your mutuals a little about you..."
                        style={{ minHeight: '64px' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Avatar Accent Color
                      </label>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                        {['#D95D39', '#2A7B5C', '#2E6F95', '#D48C46', '#7A5C61', '#3D8B6E'].map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setEditAvatarColor(col)}
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '999px',
                              background: col,
                              border: editAvatarColor === col ? '2px solid var(--text-primary)' : '2px solid transparent',
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="btn btn-ghost btn-sm"
                      >
                        Cancel
                      </button>
                      <button id="profile-save-btn" type="submit" className="btn btn-primary btn-sm">
                        Save Profile
                      </button>
                    </div>
                  </form>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.5rem',
                    paddingTop: '0.85rem',
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.86rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>{myOwnPosts.length}</strong>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>Posts</span>
                  </div>
                  <button
                    id="profile-toggle-mutuals-btn"
                    type="button"
                    onClick={() => setShowProfileMutuals((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      font: 'inherit',
                      color: 'inherit',
                      cursor: 'pointer',
                      textDecoration: showProfileMutuals ? 'underline' : 'none',
                      textUnderlineOffset: '3px',
                    }}
                    title="View and manage mutual connections"
                  >
                    <strong>{mutuals.length}</strong>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>Mutuals</span>
                  </button>
                  <div>
                    <strong>{zones.length}</strong>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>Zones</span>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    <button
                      id="profile-copy-invite-link-btn"
                      type="button"
                      onClick={() => {
                        const url =
                          typeof window !== 'undefined'
                            ? `${window.location.origin}/?invite=${currentUser.username}`
                            : `/?invite=${currentUser.username}`;
                        navigator.clipboard?.writeText(url);
                        setInviteCopied(true);
                        window.setTimeout(() => setInviteCopied(false), 2200);
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <Copy size={13} />
                      <span>{inviteCopied ? 'Copied Invite Link' : 'Copy Invite Link'}</span>
                    </button>
                  </div>
                </div>

                {showProfileMutuals && (
                  <div
                    className="anim-slide-in"
                    style={{
                      marginTop: '0.9rem',
                      paddingTop: '0.9rem',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.6rem',
                    }}
                  >
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Mutual Connections ({mutuals.length})
                    </div>
                    {mutuals.length === 0 ? (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        No mutual connections yet.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {mutuals.map((m) => {
                          const isMuted = (state.mutedUserIds || []).includes(m.id);
                          return (
                            <div key={m.id} className="mutual-row">
                              <button
                                type="button"
                                onClick={() => openUserProfile(m.id)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.7rem',
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                  flex: 1,
                                  minWidth: 0,
                                }}
                                title={`View ${m.display_name}'s profile`}
                              >
                                <div className="avatar-circle sm" style={{ backgroundColor: m.avatar_color }}>
                                  {getInitials(m.display_name)}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: '0.86rem', fontWeight: 650, color: 'var(--text-primary)' }}>{m.display_name}</div>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>@{m.username}</div>
                                </div>
                              </button>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  onClick={() => handleToggleMuteUser(m.id)}
                                  className="btn btn-secondary btn-sm"
                                  style={isMuted ? { color: 'var(--zone-amber-text)' } : undefined}
                                  title={isMuted ? `Unmute @${m.username}` : `Mute @${m.username}'s posts and events`}
                                >
                                  {isMuted ? 'Unmute' : 'Mute'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMutual(m.id)}
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--zone-rose-text)' }}
                                  title={`Remove @${m.username}`}
                                >
                                  <UserMinus size={13} />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>

              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-muted)',
                  padding: '0.25rem 0.25rem 0',
                }}
              >
                Your Posts ({myOwnPosts.length})
              </div>

              {myOwnPosts.length === 0 ? (
                <section className="matrix-card">
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    You haven&apos;t posted anything yet.
                  </p>
                </section>
              ) : (
                myOwnPosts.map((p) => renderPostCard(p))
              )}
            </>
            );
          })()}

          {/* PAGE 7: SETTINGS (Divided into Category Sub-Pages) */}
          {activePage === 'settings' && (() => {
            const isHiddenFromSearch = currentUser.is_discoverable === 0;
            const categories: Array<{
              id: SettingsSection;
              title: string;
              desc: string;
              badge: string;
              icon: React.ReactNode;
            }> = [
              {
                id: 'appearance',
                title: 'Appearance',
                desc: 'Theme, compact feed density, and motion preferences.',
                badge: theme === 'dark' ? 'Dark' : 'Light',
                icon: theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />,
              },
              {
                id: 'notifications',
                title: 'Notifications',
                desc: 'Connection requests, replies, reactions, events, and quiet mode.',
                badge: userPrefs.quietMode ? 'Quiet' : 'Active',
                icon: <Bell size={18} />,
              },
              {
                id: 'privacy',
                title: 'Privacy & Safety',
                desc: 'Search visibility, activity status, and shared zone invites.',
                badge: isHiddenFromSearch ? 'Hidden' : 'Discoverable',
                icon: <Shield size={18} />,
              },
              {
                id: 'feed',
                title: 'Feed & Content',
                desc: 'Default post duration, zone badges, and media playback.',
                badge:
                  userPrefs.defaultPostDuration === 'forever'
                    ? 'Forever'
                    : userPrefs.defaultPostDuration === '24'
                      ? '24h'
                      : '7d',
                icon: <Sliders size={18} />,
              },
              {
                id: 'account',
                title: 'Account & Security',
                desc: 'Change your password and copy your invite link.',
                badge: `@${currentUser.username}`,
                icon: <User size={18} />,
              },
              {
                id: 'session',
                title: 'Data & Session',
                desc: 'Export your data, reset preferences, or log out.',
                badge: 'Account',
                icon: <Database size={18} />,
              },
            ];

            const activeMeta = categories.find((c) => c.id === settingsSection);

            const renderSwitch = (
              id: string,
              checked: boolean,
              onToggle: () => void,
              title?: string
            ) => (
              <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={onToggle}
                className={`theme-switch ${checked ? 'on' : ''}`}
                title={title}
              >
                <span className="theme-switch-thumb" />
              </button>
            );

            const renderSettingRow = (
              icon: React.ReactNode,
              title: string,
              desc: string,
              control: React.ReactNode
            ) => (
              <div className="theme-toggle-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-primary)',
                      flexShrink: 0,
                    }}
                  >
                    {icon}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {desc}
                    </div>
                  </div>
                </div>
                {control}
              </div>
            );

            if (!settingsSection) {
              return (
                <>
                  <section className="stream-header-card">
                    <h1 className="stream-h1">Settings</h1>
                    <p className="stream-subtitle">
                      Choose a category to manage your Zoned preferences, privacy, and account.
                    </p>
                  </section>

                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        id={`settings-cat-${cat.id}`}
                        type="button"
                        onClick={() => {
                          setSettingsStatusMsg(null);
                          setSettingsSection(cat.id);
                        }}
                        className="theme-toggle-row"
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '10px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-subtle)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-primary)',
                              flexShrink: 0,
                            }}
                          >
                            {cat.icon}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {cat.title}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              {cat.desc}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              padding: '0.18rem 0.55rem',
                              borderRadius: 'var(--radius-pill)',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {cat.badge}
                          </span>
                          <ChevronRight size={16} color="var(--text-muted)" />
                        </div>
                      </button>
                    ))}
                  </section>
                </>
              );
            }

            return (
              <>
                <section className="stream-header-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                    <button
                      id="settings-back-btn"
                      type="button"
                      onClick={() => {
                        setSettingsStatusMsg(null);
                        setSettingsSection(null);
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <ChevronLeft size={14} />
                      <span>Back to Settings</span>
                    </button>
                    {settingsStatusMsg && (
                      <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--zone-emerald-text)' }}>
                        {settingsStatusMsg}
                      </span>
                    )}
                  </div>
                  <h1 className="stream-h1">{activeMeta?.title}</h1>
                  <p className="stream-subtitle">{activeMeta?.desc}</p>
                </section>

                {settingsSection === 'appearance' && (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {renderSettingRow(
                      theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />,
                      'Dark Theme',
                      'Switch between crisp daylight and low-light dark mode.',
                      renderSwitch('settings-dark-theme-toggle', theme === 'dark', () =>
                        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                      )
                    )}
                    {renderSettingRow(
                      <Sliders size={18} />,
                      'Compact Feed Density',
                      'Show tighter spacing on feed cards so more posts fit on screen.',
                      renderSwitch('settings-compact-feed-toggle', userPrefs.compactFeed, () =>
                        updateUserPref('compactFeed', !userPrefs.compactFeed)
                      )
                    )}
                    {renderSettingRow(
                      <Clock size={18} />,
                      'Reduce Animations',
                      'Minimize transition and pop-in motion effects across the app.',
                      renderSwitch('settings-reduce-motion-toggle', userPrefs.reduceMotion, () =>
                        updateUserPref('reduceMotion', !userPrefs.reduceMotion)
                      )
                    )}
                  </section>
                )}

                {settingsSection === 'notifications' && (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {[
                      {
                        key: 'connectionRequests' as const,
                        title: 'Connection Requests',
                        desc: 'Notify when someone sends or accepts a mutual request.',
                        icon: <UserPlus size={18} />,
                      },
                      {
                        key: 'commentsAndReplies' as const,
                        title: 'Comments & Replies',
                        desc: 'Notify when mutuals comment or reply to your posts.',
                        icon: <MessageSquare size={18} />,
                      },
                      {
                        key: 'reactions' as const,
                        title: 'Reactions',
                        desc: 'Notify when someone reacts to your posts, comments, or messages.',
                        icon: <Heart size={18} />,
                      },
                      {
                        key: 'zoneEvents' as const,
                        title: 'Zone Events',
                        desc: 'Notify about new planned events and RSVPs in your zones.',
                        icon: <Calendar size={18} />,
                      },
                    ].map((item) => (
                      <React.Fragment key={item.key}>
                        {renderSettingRow(
                          item.icon,
                          item.title,
                          item.desc,
                          renderSwitch(`settings-notif-${item.key}`, notifSettings[item.key], () =>
                            toggleNotifSetting(item.key)
                          )
                        )}
                      </React.Fragment>
                    ))}
                    {renderSettingRow(
                      <Bell size={18} />,
                      'Quiet Mode',
                      'Pause unread notification badges while keeping alerts in your Notifications tab.',
                      renderSwitch('settings-quiet-mode-toggle', userPrefs.quietMode, () =>
                        updateUserPref('quietMode', !userPrefs.quietMode)
                      )
                    )}
                  </section>
                )}

                {settingsSection === 'privacy' && (
                  <>
                    <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {renderSettingRow(
                      <EyeOff size={18} />,
                      'Hide from Search',
                      'Prevent other users from finding your account through Search (invite links still work).',
                      renderSwitch(
                        'settings-hide-from-search-toggle',
                        isHiddenFromSearch,
                        async () => {
                          const nextDiscoverable = isHiddenFromSearch;
                          setState((prev) => ({
                            ...prev,
                            currentUser: prev.currentUser
                              ? { ...prev.currentUser, is_discoverable: nextDiscoverable ? 1 : 0 }
                              : prev.currentUser,
                          }));
                          const res = await fetch('/api/auth', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'update_privacy',
                              isDiscoverable: nextDiscoverable,
                            }),
                          });
                          if (res.ok) {
                            setState(await res.json());
                            setSettingsStatusMsg(
                              nextDiscoverable ? 'Account is now discoverable' : 'Hidden from Search'
                            );
                          }
                        },
                        'Hide account from search results'
                      )
                    )}
                    {renderSettingRow(
                      <CheckCircle2 size={18} />,
                      'Show Activity Status',
                      'Let your mutuals see when you were recently active in Zones and Chat.',
                      renderSwitch('settings-activity-status-toggle', userPrefs.showActivityStatus, () =>
                        updateUserPref('showActivityStatus', !userPrefs.showActivityStatus)
                      )
                    )}
                    {renderSettingRow(
                      <Shield size={18} />,
                      'Allow Mutual Zone Invites',
                      'Allow mutuals to add you directly to Shared Mutual Zones.',
                      renderSwitch(
                        'settings-auto-join-zones-toggle',
                        currentUser.auto_join_shared_zones !== 0,
                        async () => {
                          const nextVal = currentUser.auto_join_shared_zones === 0;
                          setState((prev) => ({
                            ...prev,
                            currentUser: prev.currentUser
                              ? { ...prev.currentUser, auto_join_shared_zones: nextVal ? 1 : 0 }
                              : prev.currentUser,
                          }));
                          const res = await fetch('/api/auth', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'update_privacy',
                              autoJoinSharedZones: nextVal,
                            }),
                          });
                          if (res.ok) {
                            setState(await res.json());
                            setSettingsStatusMsg(
                              nextVal ? 'Mutual Zone invites enabled' : 'Mutual Zone invites paused'
                            );
                          }
                        }
                      )
                    )}
                  </section>

                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Muted Users ({(state.mutedUsers || []).length})
                    </div>
                    {(state.mutedUsers || []).length === 0 ? (
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        You haven&apos;t muted anyone. You can mute mutuals from your Profile → Mutuals list.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {(state.mutedUsers || []).map((mu) => (
                          <div key={mu.id} className="mutual-row">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              <div className="avatar-circle sm" style={{ backgroundColor: mu.avatar_color }}>
                                {getInitials(mu.display_name)}
                              </div>
                              <div>
                                <div style={{ fontSize: '0.86rem', fontWeight: 650 }}>{mu.display_name}</div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>@{mu.username}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleMuteUser(mu.id)}
                              className="btn btn-secondary btn-sm"
                            >
                              Unmute
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                  </>
                )}

                {settingsSection === 'feed' && (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {renderSettingRow(
                      <Clock size={18} />,
                      'Default Post Duration',
                      'Choose how long new posts stay visible by default.',
                      <select
                        id="settings-default-duration-select"
                        className="input-field"
                        style={{ width: 'auto', minWidth: '120px' }}
                        value={userPrefs.defaultPostDuration}
                        onChange={(e) =>
                          updateUserPref(
                            'defaultPostDuration',
                            e.target.value as 'forever' | '24' | '168'
                          )
                        }
                      >
                        <option value="forever">Forever</option>
                        <option value="24">24 hours</option>
                        <option value="168">7 days</option>
                      </select>
                    )}
                    {renderSettingRow(
                      <Sliders size={18} />,
                      'Show Zone Badges on Posts',
                      'Display colored Zone pills on each post in your Home feed.',
                      renderSwitch('settings-show-zone-badges-toggle', userPrefs.showZoneBadges, () =>
                        updateUserPref('showZoneBadges', !userPrefs.showZoneBadges)
                      )
                    )}
                    {renderSettingRow(
                      <Video size={18} />,
                      'Auto-Play Videos',
                      'Automatically play shared video clips while scrolling.',
                      renderSwitch('settings-autoplay-videos-toggle', userPrefs.autoPlayVideos, () =>
                        updateUserPref('autoPlayVideos', !userPrefs.autoPlayVideos)
                      )
                    )}
                  </section>
                )}

                {settingsSection === 'account' && (
                  <>
                    <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      {renderSettingRow(
                        <Copy size={18} />,
                        'Invite Link',
                        `Share @${currentUser.username} so friends can connect even if Search is hidden.`,
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}/?invite=${currentUser.username}`;
                            navigator.clipboard?.writeText(url);
                            setSettingsStatusMsg('Invite link copied');
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          <Copy size={13} />
                          <span>Copy Link</span>
                        </button>
                      )}
                    </section>

                    <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Email Address
                      </div>
                      <form onSubmit={handleUpdateEmail} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        <input
                          id="settings-email-input"
                          type="email"
                          className="input-field"
                          placeholder="you@example.com"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          required
                        />
                        {emailErrMsg && (
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--zone-rose-text)' }}>
                            {emailErrMsg}
                          </div>
                        )}
                        {emailStatusMsg && (
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--zone-emerald-text)' }}>
                            {emailStatusMsg}
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button id="settings-save-email-btn" type="submit" className="btn btn-secondary btn-sm">
                            Update Email
                          </button>
                        </div>
                      </form>
                    </section>

                    <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <KeyRound size={16} />
                        <span>Security — Change Password</span>
                      </div>
                      <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        <input
                          id="settings-current-password"
                          type="password"
                          className="input-field"
                          placeholder="Current password"
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          required
                        />
                        <input
                          id="settings-new-password"
                          type="password"
                          className="input-field"
                          placeholder="New password (min 4 characters)"
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          required
                        />
                        {passwordChangeErr && (
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--zone-rose-text)' }}>
                            {passwordChangeErr}
                          </div>
                        )}
                        {passwordChangeMsg && (
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--zone-emerald-text)' }}>
                            {passwordChangeMsg}
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button id="settings-save-password-btn" type="submit" className="btn btn-primary btn-sm">
                            Update Password
                          </button>
                        </div>
                      </form>
                    </section>
                  </>
                )}

                {settingsSection === 'session' && (
                  <section className="matrix-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {renderSettingRow(
                      <Download size={18} />,
                      'Export Account Data',
                      'Download a JSON snapshot of your profile, zones, mutuals, and posts.',
                      <button
                        type="button"
                        onClick={() => {
                          const payload = {
                            exportedAt: new Date().toISOString(),
                            user: currentUser,
                            zones,
                            mutuals,
                            posts: allPosts.filter((p) => p.author_id === currentUser.id),
                          };
                          const blob = new Blob([JSON.stringify(payload, null, 2)], {
                            type: 'application/json',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `zoned-${currentUser.username}-export.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                          setSettingsStatusMsg('Export downloaded');
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        <Download size={13} />
                        <span>Export JSON</span>
                      </button>
                    )}
                    {renderSettingRow(
                      <Sliders size={18} />,
                      'Reset Local Preferences',
                      'Restore theme, notification, and feed settings to their defaults.',
                      <button
                        type="button"
                        onClick={() => {
                          setTheme('light');
                          setNotifSettings({
                            connectionRequests: true,
                            commentsAndReplies: true,
                            reactions: true,
                            zoneEvents: true,
                          });
                          setUserPrefs({
                            compactFeed: false,
                            reduceMotion: false,
                            quietMode: false,
                            showActivityStatus: true,
                            autoJoinSharedZones: true,
                            defaultPostDuration: 'forever',
                            showZoneBadges: true,
                            autoPlayVideos: true,
                          });
                          try {
                            window.localStorage.removeItem('zoned_theme');
                            window.localStorage.removeItem('zoned_notif_settings');
                            window.localStorage.removeItem('zoned_user_prefs');
                          } catch {
                            // ignore
                          }
                          setSettingsStatusMsg('Preferences reset');
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        Reset
                      </button>
                    )}
                    {renderSettingRow(
                      <LogOut size={18} />,
                      'Log Out',
                      'Sign out of your Zoned session on this browser.',
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="btn btn-secondary btn-sm"
                      >
                        <LogOut size={13} />
                        <span>Log Out</span>
                      </button>
                    )}
                    {renderSettingRow(
                      <Trash2 size={18} />,
                      'Delete Account',
                      'Permanently delete your account, zones, posts, and messages.',
                      confirmDeleteAccount ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAccount(false)}
                            className="btn btn-secondary btn-sm"
                          >
                            Cancel
                          </button>
                          <button
                            id="settings-confirm-delete-account-btn"
                            type="button"
                            onClick={handleDeleteAccount}
                            className="btn btn-sm"
                            style={{
                              background: '#e11d48',
                              color: '#ffffff',
                              borderColor: '#e11d48',
                            }}
                          >
                            Confirm Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          id="settings-delete-account-btn"
                          type="button"
                          onClick={() => setConfirmDeleteAccount(true)}
                          className="btn btn-sm"
                          style={{
                            background: '#e11d48',
                            color: '#ffffff',
                            borderColor: '#e11d48',
                          }}
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      )
                    )}
                  </section>
                )}
              </>
            );
          })()}

          {/* PAGE 6: BOOKMARKS (Saved Posts & Events) */}
          {activePage === 'bookmarks' && (() => {
            const bookmarkedPosts = allPosts.filter((p) => isItemBookmarked('post', p.id));
            const bookmarkedEvents = allEvents.filter((ev) => isItemBookmarked('event', ev.id));
            const totalSavedCount = bookmarkedPosts.length + bookmarkedEvents.length;
            const showEvents = bookmarkFilter === 'all' || bookmarkFilter === 'events';
            const showPosts = bookmarkFilter === 'all' || bookmarkFilter === 'posts';

            return (
              <>
                <section className="stream-header-card">
                  <div className="stream-title-row">
                    <h1 className="stream-h1">Bookmarks</h1>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Saved posts, events, and moments from your Zones.
                  </p>

                  <div className="zone-filter-tabs" role="tablist" aria-label="Filter bookmarks">
                    <button
                      id="filter-bookmarks-all"
                      type="button"
                      onClick={() => setBookmarkFilter('all')}
                      className={`zone-tab ${bookmarkFilter === 'all' ? 'active' : ''}`}
                    >
                      <span>All</span>
                      <span className="zone-tab-count">{totalSavedCount}</span>
                    </button>
                    <button
                      id="filter-bookmarks-posts"
                      type="button"
                      onClick={() => setBookmarkFilter('posts')}
                      className={`zone-tab ${bookmarkFilter === 'posts' ? 'active' : ''}`}
                    >
                      <span>Posts</span>
                      <span className="zone-tab-count">{bookmarkedPosts.length}</span>
                    </button>
                    <button
                      id="filter-bookmarks-events"
                      type="button"
                      onClick={() => setBookmarkFilter('events')}
                      className={`zone-tab ${bookmarkFilter === 'events' ? 'active' : ''}`}
                    >
                      <span>Events</span>
                      <span className="zone-tab-count">{bookmarkedEvents.length}</span>
                    </button>
                  </div>
                </section>

                {totalSavedCount === 0 ? (
                  <section
                    className="matrix-card"
                    style={{
                      padding: '2.25rem 1.5rem',
                      textAlign: 'center',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <Bookmark size={28} color="var(--text-muted)" />
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                      No bookmarks saved yet
                    </div>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '360px' }}>
                      Tap the bookmark icon on any post or planned event to save it here for quick access.
                    </p>
                  </section>
                ) : (
                  <>
                    {showEvents && bookmarkedEvents.length > 0 && (
                      <>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            color: 'var(--text-muted)',
                            padding: '0.25rem 0.25rem 0',
                          }}
                        >
                          Saved Events ({bookmarkedEvents.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {bookmarkedEvents.map(renderEventCard)}
                        </div>
                      </>
                    )}

                    {showEvents && bookmarkFilter === 'events' && bookmarkedEvents.length === 0 && (
                      <section className="matrix-card">
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          You haven&apos;t bookmarked any events yet.
                        </p>
                      </section>
                    )}

                    {showPosts && bookmarkedPosts.length > 0 && (
                      <>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            color: 'var(--text-muted)',
                            padding: '0.25rem 0.25rem 0',
                          }}
                        >
                          Saved Posts ({bookmarkedPosts.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {bookmarkedPosts.map((p) => renderPostCard(p, { compact: true }))}
                        </div>
                      </>
                    )}

                    {showPosts && bookmarkFilter === 'posts' && bookmarkedPosts.length === 0 && (
                      <section className="matrix-card">
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          You haven&apos;t bookmarked any posts yet.
                        </p>
                      </section>
                    )}
                  </>
                )}
              </>
            );
          })()}
        </main>

        {/* RIGHT RAIL: EVENTS (ABOVE YOUR ZONES) + ZONES & SUB-ZONES BUILDER (ONLY ON HOME PAGE) */}
        {activePage === 'home' && (
        <aside className="right-rail">
          {/* EVENTS TAB ABOVE YOUR ZONES */}
          <div className="inspector-card">
            <div className="inspector-title">
              <button
                id="toggle-fold-events-btn"
                type="button"
                onClick={() => setIsEventsMenuFolded((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  font: 'inherit',
                  color: 'inherit',
                  textTransform: 'inherit',
                  letterSpacing: 'inherit',
                }}
                title={isEventsMenuFolded ? 'Expand Events menu' : 'Fold Events menu'}
              >
                {isEventsMenuFolded ? (
                  <ChevronRight size={15} color="var(--text-secondary)" />
                ) : (
                  <ChevronDown size={15} color="var(--text-secondary)" />
                )}
                <Calendar size={14} color="var(--accent-primary)" />
                <span>
                  {selectedZoneFilter === 'all'
                    ? `Events (${filteredEvents.length})`
                    : `${zones.find((z) => z.id === selectedZoneFilter)?.name || 'Zone'} Events (${filteredEvents.length})`}
                </span>
              </button>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <button
                  id="toggle-rejected-events-btn"
                  type="button"
                  onClick={() => {
                    setIsEventsMenuFolded(false);
                    setShowRejectedEvents((v) => !v);
                  }}
                  className={`btn btn-sm ${showRejectedEvents ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ padding: '0.2rem 0.5rem', fontSize: '0.71rem' }}
                  title="View rejected events"
                >
                  <span>Rejected ({(state.rejectedEvents || []).length})</span>
                </button>
                <button
                  id="toggle-new-event-btn"
                  type="button"
                  onClick={() => {
                    if (selectedZoneFilter !== 'all') {
                      setSelectedEventZones([selectedZoneFilter]);
                    } else if (zones[0]) {
                      setSelectedEventZones([zones[0].id]);
                    }
                    setIsEventsMenuFolded(false);
                    setShowRejectedEvents(false);
                    setShowEventForm((v) => !v);
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                >
                  <Plus size={12} />
                  <span>New Event</span>
                </button>
              </div>
            </div>

            {!isEventsMenuFolded && (
              <>
            {pendingDeletedEvent && (
              <div
                key={pendingDeletedEvent.key}
                className="anim-pop-in"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '0.55rem 0.7rem 0.7rem',
                  borderRadius: 'var(--radius-md)',
                  background: '#09090b',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    minWidth: 0,
                  }}
                >
                  <Calendar size={12} style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Deleted <strong>{pendingDeletedEvent.event.title}</strong>
                  </span>
                </span>
                <button
                  id="undo-delete-event-btn"
                  type="button"
                  onClick={handleUndoDeleteEvent}
                  style={{
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-sm)',
                    background: '#ffffff',
                    color: '#09090b',
                    border: 'none',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  Undo
                </button>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    height: '3px',
                    background: 'var(--accent-primary)',
                    animation: 'undoProgressShrink 5000ms linear forwards',
                  }}
                />
              </div>
            )}

            {showEventForm && (
              <form
                onSubmit={handleCreateEvent}
                className="anim-pop-in"
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-strong)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <input
                  id="event-title-input"
                  className="input-field"
                  placeholder="Event title (e.g. Friday Dinner)"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  required
                />
                <input
                  id="event-date-input"
                  className="input-field"
                  placeholder="Date & time (e.g. Sat, Dec 12 · 7 PM)"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
                <input
                  id="event-location-input"
                  className="input-field"
                  placeholder="Location (optional)"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                />
                <textarea
                  id="event-description-input"
                  className="input-field"
                  rows={2}
                  placeholder="Description (e.g. Bring board games & warm clothes)"
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  style={{ resize: 'vertical' }}
                />

                {selectedZoneFilter === 'all' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Zone:
                    </span>
                    {zones.map((z) => {
                      const sel = selectedEventZones.includes(z.id);
                      const pal = getZonePalette(z.color);
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() =>
                            setSelectedEventZones((prev) =>
                              sel ? prev.filter((id) => id !== z.id) : [...prev, z.id]
                            )
                          }
                          className={`zone-select-chip ${sel ? 'selected' : ''}`}
                          style={{ padding: '0.18rem 0.5rem', fontSize: '0.72rem' }}
                        >
                          <span
                            className="zone-pill-dot"
                            style={{ background: pal.hex }}
                          />
                          <span>{formatZoneLabel(z)}</span>
                          {sel && <Check size={10} color="var(--accent-primary)" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowEventForm(false)}
                    className="btn btn-ghost btn-sm"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Add
                  </button>
                </div>
              </form>
            )}

            {showRejectedEvents ? (
              (state.rejectedEvents || []).length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  No rejected events.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {(state.rejectedEvents || []).map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: '0.65rem 0.75rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {ev.title}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {ev.event_date} · @{ev.creator_username}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestoreEvent(ev.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.7rem', flexShrink: 0 }}
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <>
                {filteredEvents.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.2rem' }}>
                    <button
                      type="button"
                      onClick={() => setEventsTab('upcoming')}
                      className={`btn btn-sm ${eventsTab === 'upcoming' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ padding: '0.16rem 0.5rem', fontSize: '0.7rem' }}
                    >
                      Upcoming ({upcomingEvents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventsTab('past')}
                      className={`btn btn-sm ${eventsTab === 'past' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ padding: '0.16rem 0.5rem', fontSize: '0.7rem' }}
                    >
                      Past ({pastEvents.length})
                    </button>
                  </div>
                )}
                {visibleSidebarEvents.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {eventsTab === 'past'
                      ? 'No past events for this Zone.'
                      : 'No upcoming events for this Zone yet.'}
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {visibleSidebarEvents.map(renderEventCard)}
                  </div>
                )}
              </>
            )}
              </>
            )}
          </div>

          <div className="inspector-card">
            <div className="inspector-title">
              <button
                id="toggle-fold-zones-btn"
                type="button"
                onClick={() => setIsZonesMenuFolded((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  font: 'inherit',
                  color: 'inherit',
                  textTransform: 'inherit',
                  letterSpacing: 'inherit',
                }}
                title={isZonesMenuFolded ? 'Expand Your Zones menu' : 'Fold Your Zones menu'}
              >
                {isZonesMenuFolded ? (
                  <ChevronRight size={15} color="var(--text-secondary)" />
                ) : (
                  <ChevronDown size={15} color="var(--text-secondary)" />
                )}
                <span>Your Zones ({zones.length})</span>
              </button>
              <button
                id="toggle-zone-builder-btn"
                type="button"
                onClick={() => {
                  setNewZoneParentId('');
                  setIsZonesMenuFolded(false);
                  setShowZoneBuilder((v) => !v);
                }}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
              >
                <Plus size={12} />
                <span>New Zone</span>
              </button>
            </div>

            {!isZonesMenuFolded && (
              <>
            {pendingDeletedZone && (
              <div
                key={pendingDeletedZone.key}
                className="anim-pop-in"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '0.55rem 0.7rem 0.7rem',
                  borderRadius: 'var(--radius-md)',
                  background: '#09090b',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    minWidth: 0,
                  }}
                >
                  <span
                    className="zone-pill-dot"
                    style={{
                      background: getZonePalette(pendingDeletedZone.zone.color).hex,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Deleted <strong>{pendingDeletedZone.zone.name}</strong>
                  </span>
                </span>
                <button
                  id="undo-delete-zone-btn"
                  type="button"
                  onClick={handleUndoDeleteZone}
                  style={{
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-sm)',
                    background: '#ffffff',
                    color: '#09090b',
                    border: 'none',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  Undo
                </button>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    height: '3px',
                    background: getZonePalette(pendingDeletedZone.zone.color).hex,
                    animation: 'undoProgressShrink 5000ms linear forwards',
                  }}
                />
              </div>
            )}

            {showZoneBuilder && (
              <form
                onSubmit={handleCreateCustomZone}
                className="anim-pop-in"
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-strong)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {newZoneParentId
                    ? `Branch sub-zone from ${zones.find((z) => z.id === newZoneParentId)?.name}`
                    : 'Create Zone or Sub-Zone'}
                </div>

                <input
                  id="custom-zone-name-input"
                  className="input-field"
                  placeholder="Zone name (e.g. Job A, Close Friends)"
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  required
                />

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Branch off from:
                  </label>
                  <select
                    id="custom-zone-parent-select"
                    className="input-field"
                    value={newZoneParentId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setNewZoneParentId(pid);
                      const p = zones.find((z) => z.id === pid);
                      if (p) setNewZoneColor(getZonePalette(p.color).hex);
                    }}
                  >
                    <option value="">None (Entirely new top-level Zone)</option>
                    {rootZones.map((rz) => (
                      <option key={rz.id} value={rz.id}>
                        Branch from {rz.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    padding: '0.2rem 0',
                  }}
                >
                  <input
                    id="custom-zone-shared-checkbox"
                    type="checkbox"
                    checked={newZoneIsShared}
                    onChange={(e) => setNewZoneIsShared(e.target.checked)}
                  />
                  <span>Shared Mutual Zone (shared group feed)</span>
                </label>

                {newZoneIsShared && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      padding: '0.45rem 0.55rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Add mutuals to this shared group feed:
                    </span>
                    {mutuals.length === 0 ? (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        No mutuals yet. You can add members after connecting.
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {mutuals.map((m) => {
                          const selected = newZoneMembers.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                setNewZoneMembers((prev) =>
                                  prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                                )
                              }
                              className={`zone-select-chip ${selected ? 'selected' : ''}`}
                              style={{ fontSize: '0.7rem', padding: '0.18rem 0.48rem' }}
                            >
                              <span>{m.display_name}</span>
                              {selected && <Check size={11} color="var(--accent-primary)" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Accent Color:
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                    {QUICK_COLOR_SWATCHES.map((swatch) => {
                      const isSel = getZonePalette(newZoneColor).hex.toLowerCase() === swatch.toLowerCase();
                      return (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setNewZoneColor(swatch)}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            background: swatch,
                            border: isSel ? '2px solid #09090b' : '2px solid #ffffff',
                            boxShadow: isSel ? '0 0 0 1.5px #09090b' : '0 0 0 1px var(--border-strong)',
                            cursor: 'pointer',
                          }}
                          title={swatch}
                        />
                      );
                    })}
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.15rem 0.45rem',
                        borderRadius: 'var(--radius-pill)',
                        background: '#ffffff',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                      title="Pick any custom accent color"
                    >
                      <input
                        id="custom-zone-color-picker"
                        type="color"
                        value={getZonePalette(newZoneColor).hex}
                        onChange={(e) => setNewZoneColor(e.target.value)}
                        style={{
                          width: '16px',
                          height: '16px',
                          border: 'none',
                          padding: 0,
                          background: 'transparent',
                          cursor: 'pointer',
                        }}
                      />
                      <span>Custom</span>
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowZoneBuilder(false)}
                    className="btn btn-ghost btn-sm"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Create
                  </button>
                </div>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {rootZones.map((rz) => {
                const children = getChildZones(rz.id);
                return (
                  <React.Fragment key={rz.id}>
                    {renderZoneCard(rz, false)}
                    {children.map((cz) => renderZoneCard(cz, true))}
                  </React.Fragment>
                );
              })}
            </div>
              </>
            )}
          </div>
        </aside>
        )}
      </div>

      {/* POST DELETE CONFIRMATION MODAL */}
      {confirmDeletePostId && (
        <div
          className="modal-backdrop"
          onClick={() => setConfirmDeletePostId(null)}
        >
          <div
            className="modal-card anim-pop-in"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '370px', padding: '1.35rem', gap: '0.9rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Delete post?
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDeletePostId(null)}
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.2rem' }}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Are you sure you want to delete this post? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
              <button
                id="cancel-delete-post-btn"
                type="button"
                onClick={() => setConfirmDeletePostId(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                id="confirm-delete-post-btn"
                type="button"
                onClick={() => handleDeletePost(confirmDeletePostId)}
                className="btn btn-sm"
                style={{
                  background: '#e11d48',
                  color: '#ffffff',
                  borderColor: '#e11d48',
                }}
              >
                <Trash2 size={14} />
                <span>Delete Post</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div
          className="modal-backdrop"
          onClick={() => setLightboxUrl(null)}
          style={{ zIndex: 9999, background: 'rgba(9, 9, 11, 0.88)', padding: '1.5rem' }}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="btn btn-secondary btn-sm"
            style={{
              position: 'fixed',
              top: '1.25rem',
              right: '1.25rem',
              borderRadius: '999px',
              padding: '0.45rem',
            }}
            title="Close photo (Esc)"
          >
            <X size={18} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Full screen preview"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '88vh',
              borderRadius: '14px',
              objectFit: 'contain',
              boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
            }}
          />
        </div>
      )}

      {/* PERMANENT BOTTOM-LEFT ZONED LOGO + HOME POST BUTTON */}
      {isLogoMenuOpen && (
        <div
          className="logo-popover-backdrop"
          onClick={() => setIsLogoMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <div className="permanent-corner-stack">
        {isLogoMenuOpen && (
          <div id="logo-popover-menu" className="logo-popover-menu anim-pop-in" role="menu">
            <button
              id="logo-menu-logout-btn"
              type="button"
              onClick={() => {
                setIsLogoMenuOpen(false);
                handleLogout();
              }}
              className="logo-popover-item danger"
              role="menuitem"
            >
              <LogOut size={15} />
              <span>Log Out</span>
            </button>
          </div>
        )}
        {activePage === 'home' && !isComposerOpen && (
          <button
            id="composer-open-btn"
            type="button"
            onClick={() => {
              setIsComposerOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="btn btn-primary floating-create-post-btn"
            style={
              activeZonePalette
                ? ({
                    '--accent-primary': activeZonePalette.hex,
                    '--accent-primary-hover': activeZonePalette.hex,
                  } as React.CSSProperties)
                : undefined
            }
            title="Create a post"
            aria-label="Create a post"
          >
            <Plus size={20} strokeWidth={2.4} />
          </button>
        )}
        <button
          id="permanent-bottom-left-logo"
          type="button"
          onClick={() => setIsLogoMenuOpen((prev) => !prev)}
          className={`permanent-corner-logo ${activeZonePalette ? 'zone-accent-active' : ''}`}
          style={
            activeZonePalette
              ? ({
                  '--accent-primary': activeZonePalette.hex,
                  '--accent-primary-soft': activeZonePalette.soft,
                  '--accent-border': activeZonePalette.border,
                } as React.CSSProperties)
              : undefined
          }
          title="Zoned Menu"
          aria-expanded={isLogoMenuOpen}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/zoned_logo.jpg"
            alt="Zoned Logo"
            style={{
              display: 'block',
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              objectFit: 'cover',
              flexShrink: 0,
            }}
          />
        </button>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="mobile-nav" aria-label="Mobile Navigation">
        <button
          type="button"
          onClick={() => setActivePage('home')}
          className={`btn ${activePage === 'home' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <Home size={16} />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('search')}
          className={`btn ${activePage === 'search' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <Search size={16} />
          <span>Search</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('chat')}
          className={`btn ${activePage === 'chat' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <MessageCircle size={16} />
          <span>Chat</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('notifications')}
          className={`btn ${activePage === 'notifications' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <Bell size={16} />
          <span>Notifications</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('bookmarks')}
          className={`btn ${activePage === 'bookmarks' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <Bookmark size={16} />
          <span>Bookmarks</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setViewingProfileUserId(null);
            setActivePage('profile');
          }}
          className={`btn ${activePage === 'profile' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <User size={16} />
          <span>Profile</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('settings')}
          className={`btn ${activePage === 'settings' ? 'btn-primary' : 'btn-ghost'} btn-sm`}
        >
          <Settings size={16} />
          <span>Settings</span>
        </button>
      </nav>
    </>
  );
}
