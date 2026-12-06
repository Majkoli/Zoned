import { cookies } from 'next/headers';
import { getDb, createDefaultZonesForUser, hashPassword } from './db';

export const SESSION_COOKIE = 'zoned_user_id';

export interface UserRecord {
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
}

export async function getCurrentUser(): Promise<UserRecord | null> {
  const db = getDb();
  const cookieStore = await cookies();
  const userIdCookie = cookieStore.get(SESSION_COOKIE)?.value;

  if (userIdCookie === 'logged_out') {
    return null;
  }

  if (userIdCookie) {
    const user = db
      .prepare(
        'SELECT id, username, display_name, email, bio, avatar_color, avatar_url, is_discoverable, auto_join_shared_zones, last_seen_post_at, created_at FROM users WHERE id = ?'
      )
      .get(userIdCookie) as UserRecord | undefined;
    if (user) return user;
  }

  const defaultUser = db
    .prepare(
      'SELECT id, username, display_name, email, bio, avatar_color, avatar_url, is_discoverable, auto_join_shared_zones, last_seen_post_at, created_at FROM users WHERE id = ?'
    )
    .get('u_alex') as UserRecord | undefined;

  return defaultUser ?? null;
}

export function getFullStateForUser(userId: string) {
  const db = getDb();

  const currentUser = db
    .prepare(
      'SELECT id, username, display_name, email, bio, avatar_color, avatar_url, is_discoverable, auto_join_shared_zones, last_seen_post_at, created_at FROM users WHERE id = ?'
    )
    .get(userId) as UserRecord | undefined;

  if (!currentUser) {
    throw new Error('User not found');
  }

  const allAccounts = db
    .prepare(
      'SELECT id, username, display_name, bio, avatar_color, avatar_url FROM users ORDER BY created_at ASC'
    )
    .all() as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    avatar_url?: string | null;
  }>;

  const zones = db
    .prepare(
      `SELECT id, owner_id, name, slug, color, description, parent_zone_id, is_shared, allow_member_invites, created_at
       FROM zones
       WHERE owner_id = ?
          OR (is_shared = 1 AND EXISTS (
            SELECT 1 FROM zone_members zm WHERE zm.zone_id = zones.id AND zm.member_user_id = ?
          ))
       ORDER BY created_at ASC`
    )
    .all(userId, userId) as Array<{
    id: string;
    owner_id: string;
    name: string;
    slug: string;
    color: string;
    description: string;
    parent_zone_id: string | null;
    is_shared: number;
    allow_member_invites: number;
    created_at: number;
  }>;

  const zoneMemberRows = db
    .prepare(
      `SELECT zm.zone_id, zm.member_user_id
       FROM zone_members zm
       JOIN zones z ON z.id = zm.zone_id
       WHERE z.owner_id = ?
          OR (z.is_shared = 1 AND EXISTS (
            SELECT 1 FROM zone_members zm2 WHERE zm2.zone_id = z.id AND zm2.member_user_id = ?
          ))`
    )
    .all(userId, userId) as Array<{ zone_id: string; member_user_id: string }>;

  const mutualRows = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, f1.created_at as connected_at
       FROM users u
       JOIN follows f1 ON f1.following_id = u.id AND f1.follower_id = ?
       JOIN follows f2 ON f2.follower_id = u.id AND f2.following_id = ?
       WHERE u.id != ?
       ORDER BY u.display_name ASC`
    )
    .all(userId, userId, userId) as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    connected_at: number;
  }>;

  const mutuals = mutualRows.map((m) => {
    const memberZones = zoneMemberRows
      .filter((zm) => zm.member_user_id === m.id)
      .map((zm) => zm.zone_id);
    return {
      ...m,
      zoneIds: memberZones,
    };
  });

  const incomingRequests = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, f.created_at as requested_at
       FROM users u
       JOIN follows f ON f.follower_id = u.id AND f.following_id = ?
       WHERE NOT EXISTS (
         SELECT 1 FROM follows f_back
         WHERE f_back.follower_id = ? AND f_back.following_id = u.id
       )
       ORDER BY f.created_at DESC`
    )
    .all(userId, userId) as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    requested_at: number;
  }>;

  const outgoingRequests = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, f.created_at as requested_at
       FROM users u
       JOIN follows f ON f.following_id = u.id AND f.follower_id = ?
       WHERE NOT EXISTS (
         SELECT 1 FROM follows f_back
         WHERE f_back.follower_id = u.id AND f_back.following_id = ?
       )
       ORDER BY f.created_at DESC`
    )
    .all(userId, userId) as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    requested_at: number;
  }>;

  // Discoverable users for Search: sorted by number of mutual friends with userId DESC
  const rawOtherUsers = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color
       FROM users u
       WHERE u.id != ?
         AND u.is_discoverable = 1
         AND NOT EXISTS (
           SELECT 1 FROM follows f1
           JOIN follows f2 ON f2.follower_id = u.id AND f2.following_id = ?
           WHERE f1.follower_id = ? AND f1.following_id = u.id
         )
       ORDER BY u.display_name ASC`
    )
    .all(userId, userId, userId) as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
  }>;

  const myMutualIds = new Set(mutualRows.map((m) => m.id));
  const outgoingSet = new Set(outgoingRequests.map((r) => r.id));
  const incomingSet = new Set(incomingRequests.map((r) => r.id));

  const otherUsers = rawOtherUsers
    .map((candidate) => {
      // Find all users who are mutuals with candidate AND also mutuals with currentUser
      const candidateMutualRows = db
        .prepare(
          `SELECT u.id, u.username, u.display_name
           FROM users u
           JOIN follows f1 ON f1.following_id = u.id AND f1.follower_id = ?
           JOIN follows f2 ON f2.follower_id = u.id AND f2.following_id = ?
           WHERE u.id != ?`
        )
        .all(candidate.id, candidate.id, candidate.id) as Array<{
        id: string;
        username: string;
        display_name: string;
      }>;

      const sharedMutuals = candidateMutualRows.filter((cm) => myMutualIds.has(cm.id));
      const status: 'none' | 'outgoing' | 'incoming' = outgoingSet.has(candidate.id)
        ? 'outgoing'
        : incomingSet.has(candidate.id)
        ? 'incoming'
        : 'none';

      return {
        ...candidate,
        mutualFriendsCount: sharedMutuals.length,
        mutualFriendNames: sharedMutuals.map((sm) => sm.display_name),
        connectionStatus: status,
      };
    })
    .sort((a, b) => {
      if (b.mutualFriendsCount !== a.mutualFriendsCount) {
        return b.mutualFriendsCount - a.mutualFriendsCount;
      }
      return a.display_name.localeCompare(b.display_name);
    });

  const nowTs = Date.now();
  const rawPosts = db
    .prepare(
      `SELECT DISTINCT
         p.id,
         p.author_id,
         p.content,
         p.image_url,
         p.video_url,
         p.expires_at,
         p.is_all_zones,
         p.is_pinned,
         p.created_at,
         u.username as author_username,
         u.display_name as author_display_name,
         u.avatar_color as author_avatar_color
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE (p.expires_at IS NULL OR p.expires_at > ?)
         AND NOT EXISTS (
           SELECT 1 FROM user_mutes um
           WHERE um.user_id = ? AND um.muted_user_id = p.author_id
         )
         AND (
           p.author_id = ?
           OR (
             EXISTS (
               SELECT 1 FROM follows f1
               WHERE f1.follower_id = ? AND f1.following_id = p.author_id
             )
             AND EXISTS (
               SELECT 1 FROM follows f2
               WHERE f2.follower_id = p.author_id AND f2.following_id = ?
             )
               AND (
                 p.is_all_zones = 1
                 OR EXISTS (
                   SELECT 1 FROM post_zones pz
                   JOIN zone_members zm ON zm.zone_id = pz.zone_id
                   WHERE pz.post_id = p.id AND zm.member_user_id = ?
                 )
               )
             )
             OR EXISTS (
               SELECT 1 FROM post_zones pz
               JOIN zones z ON z.id = pz.zone_id
               JOIN zone_members zm ON zm.zone_id = z.id
               WHERE pz.post_id = p.id AND z.is_shared = 1 AND zm.member_user_id = ?
             )
           )
         ORDER BY p.is_pinned DESC, p.created_at DESC`
    )
    .all(nowTs, userId, userId, userId, userId, userId, userId) as Array<{
    id: string;
    author_id: string;
    content: string;
    image_url: string | null;
    video_url: string | null;
    expires_at: number | null;
    is_all_zones: number;
    is_pinned: number;
    created_at: number;
    author_username: string;
    author_display_name: string;
    author_avatar_color: string;
  }>;

  const posts = rawPosts.map((post) => {
    const isOwnPost = post.author_id === userId;

    const postLinkedZones = db
      .prepare(
        `SELECT z.id, z.name, z.color, z.is_shared
         FROM post_zones pz
         JOIN zones z ON z.id = pz.zone_id
         WHERE pz.post_id = ?`
      )
      .all(post.id) as Array<{ id: string; name: string; color: string; is_shared: number }>;

    const authorTargetZones = isOwnPost
      ? postLinkedZones.map((z) => ({ id: z.id, name: z.name, color: z.color }))
      : [];

    const sharedPostZoneIds = postLinkedZones
      .filter((z) => z.is_shared === 1 && zones.some((vz) => vz.id === z.id))
      .map((z) => z.id);

    const viewerZonesForAuthor = isOwnPost
      ? postLinkedZones.map((z) => z.id)
      : Array.from(
          new Set([
            ...sharedPostZoneIds,
            ...zoneMemberRows
              .filter(
                (zm) =>
                  zm.member_user_id === post.author_id &&
                  zones.some((vz) => vz.id === zm.zone_id && !vz.is_shared)
              )
              .map((zm) => zm.zone_id),
          ])
        );

    const viewerZoneBadges = zones
      .filter((z) => viewerZonesForAuthor.includes(z.id))
      .map((z) => ({ id: z.id, name: z.name, color: z.color }));

    const reactions = db
      .prepare(
        `SELECT pr.emoji, pr.user_id, u.display_name, u.username
         FROM post_reactions pr
         JOIN users u ON u.id = pr.user_id
         WHERE pr.post_id = ?
         ORDER BY pr.created_at ASC`
      )
      .all(post.id) as Array<{
      emoji: string;
      user_id: string;
      display_name: string;
      username: string;
    }>;

    const rawComments = db
      .prepare(
        `SELECT pc.id, pc.author_id, pc.parent_comment_id, pc.content, pc.image_url, pc.video_url, pc.gif_url, pc.created_at,
                u.username as author_username, u.display_name as author_display_name, u.avatar_color as author_avatar_color
         FROM post_comments pc
         JOIN users u ON u.id = pc.author_id
         WHERE pc.post_id = ?
         ORDER BY pc.created_at ASC`
      )
      .all(post.id) as Array<{
      id: string;
      author_id: string;
      parent_comment_id: string | null;
      content: string;
      image_url: string | null;
      video_url: string | null;
      gif_url: string | null;
      created_at: number;
      author_username: string;
      author_display_name: string;
      author_avatar_color: string;
    }>;

    const comments = rawComments.map((c) => {
      const commentReactions = db
        .prepare(
          `SELECT cr.emoji, cr.user_id, u.display_name, u.username
           FROM comment_reactions cr
           JOIN users u ON u.id = cr.user_id
           WHERE cr.comment_id = ?
           ORDER BY cr.created_at ASC`
        )
        .all(c.id) as Array<{
        emoji: string;
        user_id: string;
        display_name: string;
        username: string;
      }>;
      return {
        ...c,
        reactions: commentReactions,
      };
    });

    return {
      ...post,
      is_pinned: Boolean(post.is_pinned),
      isOwnPost,
      authorTargetZones,
      viewerZoneIds: viewerZonesForAuthor,
      viewerZoneBadges,
      reactions,
      comments,
    };
  });

  // Load Chat Threads for currentUser
  const threadRows = db
    .prepare(
      `SELECT ct.id, ct.name, ct.is_group, ct.avatar_color, ct.created_at, cp.last_read_at
       FROM chat_threads ct
       JOIN chat_participants cp ON cp.thread_id = ct.id
       WHERE cp.user_id = ?
       ORDER BY ct.is_group DESC, ct.created_at DESC`
    )
    .all(userId) as Array<{
    id: string;
    name: string;
    is_group: number;
    avatar_color: string;
    created_at: number;
    last_read_at: number;
  }>;

  const chatThreads = threadRows.map((thread) => {
    const participants = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.avatar_color
         FROM chat_participants cp
         JOIN users u ON u.id = cp.user_id
         WHERE cp.thread_id = ?`
      )
      .all(thread.id) as Array<{
      id: string;
      username: string;
      display_name: string;
      avatar_color: string;
    }>;

    const rawMessages = db
      .prepare(
        `SELECT cm.id, cm.thread_id, cm.sender_id, cm.content, cm.created_at,
                cm.image_url, cm.video_url, cm.gif_url,
                u.username as sender_username, u.display_name as sender_display_name, u.avatar_color as sender_avatar_color
         FROM chat_messages cm
         JOIN users u ON u.id = cm.sender_id
         WHERE cm.thread_id = ?
         ORDER BY cm.created_at ASC`
      )
      .all(thread.id) as Array<{
      id: string;
      thread_id: string;
      sender_id: string;
      content: string;
      created_at: number;
      image_url: string | null;
      video_url: string | null;
      gif_url: string | null;
      sender_username: string;
      sender_display_name: string;
      sender_avatar_color: string;
    }>;

    const reactionStmt = db.prepare(
      `SELECT r.emoji, r.user_id, u.display_name, u.username
       FROM chat_message_reactions r
       JOIN users u ON u.id = r.user_id
       WHERE r.message_id = ?
       ORDER BY r.created_at ASC`
    );
    const messages = rawMessages.map((m) => ({
      ...m,
      reactions: reactionStmt.all(m.id) as Array<{
        emoji: string;
        user_id: string;
        display_name: string;
        username: string;
      }>,
    }));

    // For direct chats (is_group == 0), display the other participant's name & color
    const otherPerson =
      thread.is_group === 0
        ? participants.find((p) => p.id !== userId) || participants[0]
        : null;

    return {
      id: thread.id,
      name: otherPerson ? otherPerson.display_name : thread.name,
      handle: otherPerson ? `@${otherPerson.username}` : `${participants.length} members`,
      isGroup: thread.is_group === 1,
      avatarColor: otherPerson ? otherPerson.avatar_color : thread.avatar_color,
      lastReadAt: thread.last_read_at || 0,
      participants,
      messages,
    };
  });

  // Load Planned Zone Events visible to currentUser (same strict mutual + Zone membership check as posts, excluding rejected events)
  const rawEvents = db
    .prepare(
      `SELECT DISTINCT
         e.id,
         e.creator_id,
         e.title,
         e.event_date,
         e.location,
         e.description,
         e.created_at,
         u.username as creator_username,
         u.display_name as creator_display_name,
         u.avatar_color as creator_avatar_color
       FROM zone_events e
       JOIN users u ON u.id = e.creator_id
       WHERE NOT EXISTS (
         SELECT 1 FROM zone_event_rejections er
         WHERE er.event_id = e.id AND er.user_id = ?
       )
         AND NOT EXISTS (
           SELECT 1 FROM user_mutes um
           WHERE um.user_id = ? AND um.muted_user_id = e.creator_id
         )
         AND (
           e.creator_id = ?
           OR (
             EXISTS (
               SELECT 1 FROM follows f1
               WHERE f1.follower_id = ? AND f1.following_id = e.creator_id
             )
             AND EXISTS (
               SELECT 1 FROM follows f2
               WHERE f2.follower_id = e.creator_id AND f2.following_id = ?
             )
             AND EXISTS (
               SELECT 1 FROM zone_event_zones ez
               JOIN zones z ON z.id = ez.zone_id
               LEFT JOIN zone_members zm ON zm.zone_id = ez.zone_id
               WHERE ez.event_id = e.id
                 AND (zm.member_user_id = ? OR (z.is_shared = 1 AND z.owner_id = ?))
             )
           )
         )
       ORDER BY e.created_at ASC`
    )
    .all(userId, userId, userId, userId, userId, userId, userId) as Array<{
    id: string;
    creator_id: string;
    title: string;
    event_date: string;
    location: string;
    description: string;
    created_at: number;
    creator_username: string;
    creator_display_name: string;
    creator_avatar_color: string;
  }>;

  const events = rawEvents.map((ev) => {
    const isOwnEvent = ev.creator_id === userId;

    const eventTargetZones = db
      .prepare(
        `SELECT z.id, z.name, z.color
         FROM zone_event_zones ez
         JOIN zones z ON z.id = ez.zone_id
         WHERE ez.event_id = ?`
      )
      .all(ev.id) as Array<{ id: string; name: string; color: string }>;

    const targetZoneIdSet = new Set(eventTargetZones.map((z) => z.id));

    const viewerZonesForEvent = isOwnEvent
      ? eventTargetZones.map((z) => z.id)
      : Array.from(
          new Set([
            ...zoneMemberRows
              .filter((zm) => zm.member_user_id === ev.creator_id)
              .map((zm) => zm.zone_id),
            ...zones
              .filter((z) => z.is_shared === 1 && targetZoneIdSet.has(z.id))
              .map((z) => z.id),
          ])
        );

    const viewerZoneBadges = zones
      .filter((z) => viewerZonesForEvent.includes(z.id))
      .map((z) => ({ id: z.id, name: z.name, color: z.color }));

    const rsvps = db
      .prepare(
        `SELECT r.user_id, u.username, u.display_name, u.avatar_color
         FROM zone_event_rsvps r
         JOIN users u ON u.id = r.user_id
         WHERE r.event_id = ?
         ORDER BY r.created_at ASC`
      )
      .all(ev.id) as Array<{
      user_id: string;
      username: string;
      display_name: string;
      avatar_color: string;
    }>;

    return {
      ...ev,
      isOwnEvent,
      viewerZoneIds: viewerZonesForEvent,
      viewerZoneBadges,
      rsvps,
    };
  });

  const bookmarks = db
    .prepare(
      `SELECT item_type, item_id, created_at
       FROM user_bookmarks
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(userId) as Array<{
    item_type: 'post' | 'event';
    item_id: string;
    created_at: number;
  }>;

  const totalPostsInSystem = (
    db.prepare('SELECT COUNT(*) as c FROM posts').get() as { c: number }
  ).c;

  const mutedUsers = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, u.avatar_url
       FROM user_mutes um
       JOIN users u ON u.id = um.muted_user_id
       WHERE um.user_id = ?
       ORDER BY um.created_at DESC`
    )
    .all(userId) as Array<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    avatar_url?: string | null;
  }>;
  const mutedUserIds = mutedUsers.map((u) => u.id);

  const mutedZoneIds = (
    db
      .prepare('SELECT zone_id FROM zone_mutes WHERE user_id = ?')
      .all(userId) as Array<{ zone_id: string }>
  ).map((r) => r.zone_id);
  const mutedZoneSet = new Set(mutedZoneIds);

  const zonesWithCounts = zones.map((z) => {
    const isShared = Boolean(z.is_shared);
    const unreadCount =
      isShared && !mutedZoneSet.has(z.id)
        ? posts.filter(
            (p) =>
              p.author_id !== userId &&
              p.created_at > currentUser.last_seen_post_at &&
              p.viewerZoneIds.includes(z.id)
          ).length
        : 0;
    return {
      ...z,
      is_shared: isShared,
      allow_member_invites: Boolean(z.allow_member_invites),
      isOwner: z.owner_id === userId,
      isMuted: mutedZoneSet.has(z.id),
      unreadCount,
      memberIds: zoneMemberRows
        .filter((zm) => zm.zone_id === z.id)
        .map((zm) => zm.member_user_id),
    };
  });

  const rawRejectedEvents = db
    .prepare(
      `SELECT DISTINCT
         e.id,
         e.creator_id,
         e.title,
         e.event_date,
         e.location,
         e.description,
         e.created_at,
         u.username as creator_username,
         u.display_name as creator_display_name,
         u.avatar_color as creator_avatar_color
       FROM zone_events e
       JOIN users u ON u.id = e.creator_id
       WHERE EXISTS (
         SELECT 1 FROM zone_event_rejections er
         WHERE er.event_id = e.id AND er.user_id = ?
       )
         AND (
           e.creator_id = ?
           OR (
             EXISTS (
               SELECT 1 FROM follows f1
               WHERE f1.follower_id = ? AND f1.following_id = e.creator_id
             )
             AND EXISTS (
               SELECT 1 FROM follows f2
               WHERE f2.follower_id = e.creator_id AND f2.following_id = ?
             )
             AND EXISTS (
               SELECT 1
               FROM zone_event_zones ez
               JOIN zones z ON z.id = ez.zone_id
               LEFT JOIN zone_members zm ON zm.zone_id = ez.zone_id
               WHERE ez.event_id = e.id
                 AND (zm.member_user_id = ? OR (z.is_shared = 1 AND z.owner_id = ?))
             )
           )
         )
       ORDER BY e.created_at DESC`
    )
    .all(userId, userId, userId, userId, userId, userId) as Array<{
    id: string;
    creator_id: string;
    title: string;
    event_date: string;
    location: string;
    description: string;
    created_at: number;
    creator_username: string;
    creator_display_name: string;
    creator_avatar_color: string;
  }>;

  const rejectedEvents = rawRejectedEvents.map((ev) => {
    const isOwnEvent = ev.creator_id === userId;
    const viewerZonesForEvent = isOwnEvent
      ? []
      : zoneMemberRows
          .filter((zm) => zm.member_user_id === ev.creator_id)
          .map((zm) => zm.zone_id);
    const viewerZoneBadges = zones
      .filter((z) => viewerZonesForEvent.includes(z.id))
      .map((z) => ({ id: z.id, name: z.name, color: z.color }));
    return {
      ...ev,
      isOwnEvent,
      viewerZoneIds: viewerZonesForEvent,
      viewerZoneBadges,
      rsvps: [] as Array<{
        user_id: string;
        username: string;
        display_name: string;
        avatar_color: string;
      }>,
    };
  });

  return {
    currentUser,
    allAccounts,
    zones: zonesWithCounts,
    mutuals,
    incomingRequests,
    outgoingRequests,
    otherUsers,
    posts,
    events,
    rejectedEvents,
    chatThreads,
    bookmarks,
    mutedUserIds,
    mutedUsers,
    mutedZoneIds,
    stats: {
      visiblePostsCount: posts.length,
      hiddenByZoneOrMutualCount: Math.max(0, totalPostsInSystem - posts.length),
      totalPostsInSystem,
    },
  };
}

export { createDefaultZonesForUser, hashPassword };
