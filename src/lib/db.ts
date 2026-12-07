import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

const DEFAULT_DB_PATH = path.join(process.cwd(), '.data', 'zoned.sqlite');
const DB_PATH = process.env.DATABASE_PATH?.trim() || DEFAULT_DB_PATH;
const DATA_DIR = path.dirname(DB_PATH);

const globalForDb = globalThis as unknown as {
  __zonedDb?: DatabaseSync;
};

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`zoned_salt_${password}`).digest('hex');
}

export function getDb(): DatabaseSync {
  if (globalForDb.__zonedDb) {
    initSchema(globalForDb.__zonedDb);
    seedChatsIfEmpty(globalForDb.__zonedDb);
    ensureSearchAndSubZoneSeed(globalForDb.__zonedDb);
    ensureEventsSeed(globalForDb.__zonedDb);
    ensureMajkoliUserSeed(globalForDb.__zonedDb);
    return globalForDb.__zonedDb;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  initSchema(db);
  seedIfEmpty(db);
  seedChatsIfEmpty(db);
  ensureSearchAndSubZoneSeed(db);
  ensureEventsSeed(db);
  ensureMajkoliUserSeed(db);

  globalForDb.__zonedDb = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE,
      display_name TEXT NOT NULL,
      bio TEXT DEFAULT '',
      avatar_color TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      last_seen_post_at INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS follows (
      follower_id TEXT NOT NULL,
      following_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zones (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      color TEXT NOT NULL,
      description TEXT DEFAULT '',
      parent_zone_id TEXT DEFAULT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_members (
      zone_id TEXT NOT NULL,
      member_user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (zone_id, member_user_id),
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE,
      FOREIGN KEY (member_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT,
      video_url TEXT DEFAULT NULL,
      expires_at INTEGER DEFAULT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS post_zones (
      post_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      PRIMARY KEY (post_id, zone_id),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS post_reactions (
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS post_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      parent_comment_id TEXT DEFAULT NULL,
      content TEXT NOT NULL,
      image_url TEXT DEFAULT NULL,
      video_url TEXT DEFAULT NULL,
      gif_url TEXT DEFAULT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comment_reactions (
      comment_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (comment_id, user_id),
      FOREIGN KEY (comment_id) REFERENCES post_comments(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      is_group INTEGER NOT NULL DEFAULT 0,
      avatar_color TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_participants (
      thread_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      PRIMARY KEY (thread_id, user_id),
      FOREIGN KEY (thread_id) REFERENCES chat_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (thread_id) REFERENCES chat_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_events (
      id TEXT PRIMARY KEY,
      creator_id TEXT NOT NULL,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      location TEXT DEFAULT '',
      description TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_event_zones (
      event_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      PRIMARY KEY (event_id, zone_id),
      FOREIGN KEY (event_id) REFERENCES zone_events(id) ON DELETE CASCADE,
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_event_rsvps (
      event_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (event_id, user_id),
      FOREIGN KEY (event_id) REFERENCES zone_events(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_event_rejections (
      event_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (event_id, user_id),
      FOREIGN KEY (event_id) REFERENCES zone_events(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_bookmarks (
      user_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, item_type, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Ensure parent_zone_id column exists on older SQLite databases
  const zoneCols = db.prepare('PRAGMA table_info(zones)').all() as Array<{ name: string }>;
  if (!zoneCols.some((c) => c.name === 'parent_zone_id')) {
    db.exec('ALTER TABLE zones ADD COLUMN parent_zone_id TEXT DEFAULT NULL;');
  }

  // Ensure email column exists on users table and backfill default emails
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'email')) {
    db.exec('ALTER TABLE users ADD COLUMN email TEXT DEFAULT NULL;');
    db.exec("UPDATE users SET email = LOWER(username) || '@zoned.app' WHERE email IS NULL;");
  }
  if (!userCols.some((c) => c.name === 'avatar_url')) {
    db.exec('ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT NULL;');
  }
  if (!userCols.some((c) => c.name === 'is_discoverable')) {
    db.exec('ALTER TABLE users ADD COLUMN is_discoverable INTEGER NOT NULL DEFAULT 1;');
  }
  if (!userCols.some((c) => c.name === 'auto_join_shared_zones')) {
    db.exec('ALTER TABLE users ADD COLUMN auto_join_shared_zones INTEGER NOT NULL DEFAULT 1;');
  }

  // Ensure video_url and expires_at columns exist on posts table
  const postCols = db.prepare('PRAGMA table_info(posts)').all() as Array<{ name: string }>;
  if (!postCols.some((c) => c.name === 'video_url')) {
    db.exec('ALTER TABLE posts ADD COLUMN video_url TEXT DEFAULT NULL;');
  }
  if (!postCols.some((c) => c.name === 'expires_at')) {
    db.exec('ALTER TABLE posts ADD COLUMN expires_at INTEGER DEFAULT NULL;');
  }
  if (!postCols.some((c) => c.name === 'is_all_zones')) {
    db.exec('ALTER TABLE posts ADD COLUMN is_all_zones INTEGER NOT NULL DEFAULT 0;');
  }
  if (!postCols.some((c) => c.name === 'is_pinned')) {
    db.exec('ALTER TABLE posts ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0;');
  }

  const chatPartCols = db.prepare('PRAGMA table_info(chat_participants)').all() as Array<{ name: string }>;
  if (!chatPartCols.some((c) => c.name === 'last_read_at')) {
    db.exec('ALTER TABLE chat_participants ADD COLUMN last_read_at INTEGER NOT NULL DEFAULT 0;');
  }

  if (!zoneCols.some((c) => c.name === 'is_shared')) {
    db.exec('ALTER TABLE zones ADD COLUMN is_shared INTEGER NOT NULL DEFAULT 0;');
  }
  if (!zoneCols.some((c) => c.name === 'allow_member_invites')) {
    db.exec('ALTER TABLE zones ADD COLUMN allow_member_invites INTEGER NOT NULL DEFAULT 0;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_mutes (
      user_id TEXT NOT NULL,
      muted_user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, muted_user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (muted_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zone_mutes (
      user_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, zone_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
    );
  `);

  // Ensure description column exists on zone_events table and backfill demo descriptions
  const eventCols = db.prepare('PRAGMA table_info(zone_events)').all() as Array<{ name: string }>;
  if (!eventCols.some((c) => c.name === 'description')) {
    db.exec("ALTER TABLE zone_events ADD COLUMN description TEXT DEFAULT '';");
  }
  db.exec(`
    UPDATE zone_events SET description = 'Heading up Friday afternoon for hikes, wood-fired pizza, and board games by the fireplace.' WHERE id = 'ev_friends_cabin' AND (description IS NULL OR description = '');
    UPDATE zone_events SET description = 'Pulling out the projector on the roof for a classic 35mm double feature and fresh espresso tonic.' WHERE id = 'ev_maya_rooftop' AND (description IS NULL OR description = '');
    UPDATE zone_events SET description = 'Fresh sourdough loaves coming out of the oven at noon—bring your appetite!' WHERE id = 'ev_family_brunch' AND (description IS NULL OR description = '');
    UPDATE zone_events SET description = 'Celebrating the Studio North v2 design system ship with tacos and courtyard coffee.' WHERE id = 'ev_work_retro' AND (description IS NULL OR description = '');
  `);

  // Ensure parent_comment_id, image_url, video_url, and gif_url exist on post_comments table
  const commentCols = db.prepare('PRAGMA table_info(post_comments)').all() as Array<{ name: string }>;
  if (!commentCols.some((c) => c.name === 'parent_comment_id')) {
    db.exec('ALTER TABLE post_comments ADD COLUMN parent_comment_id TEXT DEFAULT NULL;');
  }
  if (!commentCols.some((c) => c.name === 'image_url')) {
    db.exec('ALTER TABLE post_comments ADD COLUMN image_url TEXT DEFAULT NULL;');
  }
  if (!commentCols.some((c) => c.name === 'video_url')) {
    db.exec('ALTER TABLE post_comments ADD COLUMN video_url TEXT DEFAULT NULL;');
  }
  if (!commentCols.some((c) => c.name === 'gif_url')) {
    db.exec('ALTER TABLE post_comments ADD COLUMN gif_url TEXT DEFAULT NULL;');
  }

  // Chat media (images, videos, GIFs) and per-message emoji reactions
  const chatMsgCols = db.prepare('PRAGMA table_info(chat_messages)').all() as Array<{ name: string }>;
  for (const col of ['image_url', 'video_url', 'gif_url']) {
    if (!chatMsgCols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE chat_messages ADD COLUMN ${col} TEXT DEFAULT NULL;`);
    }
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_message_reactions (
      message_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (message_id, user_id),
      FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

export function createDefaultZonesForUser(db: DatabaseSync, userId: string, now: number) {
  const insertZone = db.prepare(`
    INSERT INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const defaults = [
    {
      id: `zone_${userId}_friends`,
      name: 'Friends',
      slug: 'friends',
      color: 'amber',
      description: 'Close friends & weekend plans',
      parent_zone_id: null,
    },
    {
      id: `zone_${userId}_family`,
      name: 'Family',
      slug: 'family',
      color: 'emerald',
      description: 'Parents, siblings & Sunday dinners',
      parent_zone_id: null,
    },
    {
      id: `zone_${userId}_coworkers`,
      name: 'Coworkers',
      slug: 'coworkers',
      color: 'sky',
      description: 'Team updates & work life',
      parent_zone_id: null,
    },
  ];

  for (const z of defaults) {
    insertZone.run(z.id, userId, z.name, z.slug, z.color, z.description, z.parent_zone_id, now);
  }
}

function seedIfEmpty(db: DatabaseSync) {
  const countRow = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (countRow.c > 0) return;

  const now = Date.now();
  const pw = hashPassword('zoned123');

  const demoUsers = [
    {
      id: 'u_alex',
      username: 'alex',
      display_name: 'Alex Rivera',
      bio: 'Keeping friends, family & work in their own lanes. No doomscrolling.',
      avatar_color: '#D95D39',
      last_seen_post_at: now - 1000 * 60 * 50,
    },
    {
      id: 'u_maya',
      username: 'maya',
      display_name: 'Maya Lin',
      bio: 'Analog photography & late-night espresso.',
      avatar_color: '#E07A5F',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_liam',
      username: 'liam',
      display_name: 'Liam O’Connor',
      bio: 'Climbing, vinyl records, weekend roadtrips.',
      avatar_color: '#D48C46',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_elena',
      username: 'elena_mom',
      display_name: 'Elena Rivera',
      bio: 'Garden tomatoes, sourdough & Sunday family brunch.',
      avatar_color: '#2A7B5C',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_marco',
      username: 'marco_bro',
      display_name: 'Marco Rivera',
      bio: 'Little brother. Architect in training.',
      avatar_color: '#3D8B6E',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_sarah',
      username: 'sarah_pm',
      display_name: 'Sarah Jenkins',
      bio: 'Staff Product Manager @ Studio North.',
      avatar_color: '#2E6F95',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_david',
      username: 'david_design',
      display_name: 'David Kim',
      bio: 'Design Systems @ Studio North.',
      avatar_color: '#3B7EA1',
      last_seen_post_at: now - 1000 * 60 * 120,
    },
    {
      id: 'u_chloe',
      username: 'chloe_ny',
      display_name: 'Chloe Vance',
      bio: 'Met at the design meetup — sent you a follow request!',
      avatar_color: '#8C6D46',
      last_seen_post_at: now,
    },
    {
      id: 'u_noah',
      username: 'noah_climb',
      display_name: 'Noah Patel',
      bio: 'Bouldering & specialty coffee.',
      avatar_color: '#B5654D',
      last_seen_post_at: now,
    },
    {
      id: 'u_sofia',
      username: 'sofia_arch',
      display_name: 'Sofia Rossi',
      bio: 'Architecture studio & urban sketching.',
      avatar_color: '#4D8B74',
      last_seen_post_at: now,
    },
    {
      id: 'u_lucas',
      username: 'lucas_dev',
      display_name: 'Lucas Meyer',
      bio: 'Frontend engineer @ Studio North.',
      avatar_color: '#467599',
      last_seen_post_at: now,
    },
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (id, username, display_name, bio, avatar_color, password_hash, last_seen_post_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const u of demoUsers) {
    insertUser.run(
      u.id,
      u.username,
      u.display_name,
      u.bio,
      u.avatar_color,
      pw,
      u.last_seen_post_at,
      now - 1000 * 60 * 60 * 24 * 7
    );
    createDefaultZonesForUser(db, u.id, now - 1000 * 60 * 60 * 24 * 7);
  }

  const insertFollow = db.prepare(`
    INSERT INTO follows (follower_id, following_id, created_at)
    VALUES (?, ?, ?)
  `);

  const addMutual = (u1: string, u2: string, t: number) => {
    insertFollow.run(u1, u2, t);
    insertFollow.run(u2, u1, t);
  };

  const baseTime = now - 1000 * 60 * 60 * 24 * 5;
  addMutual('u_alex', 'u_maya', baseTime);
  addMutual('u_alex', 'u_liam', baseTime);
  addMutual('u_alex', 'u_elena', baseTime);
  addMutual('u_alex', 'u_marco', baseTime);
  addMutual('u_alex', 'u_sarah', baseTime);

  addMutual('u_maya', 'u_liam', baseTime);
  addMutual('u_elena', 'u_marco', baseTime);

  // Mutual connections for discoverable users so Search sorts by most mutual friends:
  // Noah is mutuals with Maya, Liam, and Marco (3 mutual friends with Alex)
  addMutual('u_noah', 'u_maya', baseTime);
  addMutual('u_noah', 'u_liam', baseTime);
  addMutual('u_noah', 'u_marco', baseTime);

  // Sofia is mutuals with Marco and Elena (2 mutual friends with Alex)
  addMutual('u_sofia', 'u_marco', baseTime);
  addMutual('u_sofia', 'u_elena', baseTime);

  // Lucas is mutuals with Sarah (1 mutual friend with Alex)
  addMutual('u_lucas', 'u_sarah', baseTime);

  // David is mutuals with Sarah and Maya (2 mutual friends with Alex)
  addMutual('u_david', 'u_sarah', baseTime);
  addMutual('u_david', 'u_maya', baseTime);

  insertFollow.run('u_chloe', 'u_alex', now - 1000 * 60 * 40);

  // Seed an example branched sub-zone under Coworkers ("Studio North" branched from "Coworkers")
  db.prepare(
    `INSERT OR IGNORE INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'zone_u_alex_studio_north',
    'u_alex',
    'Studio North',
    'studio-north',
    'sky',
    'Product & design team at Studio North',
    'zone_u_alex_coworkers',
    now - 1000 * 60 * 60 * 24 * 4
  );

  const insertZoneMember = db.prepare(`
    INSERT INTO zone_members (zone_id, member_user_id, created_at)
    VALUES (?, ?, ?)
  `);

  insertZoneMember.run('zone_u_alex_friends', 'u_maya', baseTime);
  insertZoneMember.run('zone_u_alex_friends', 'u_liam', baseTime);
  insertZoneMember.run('zone_u_alex_family', 'u_elena', baseTime);
  insertZoneMember.run('zone_u_alex_family', 'u_marco', baseTime);
  insertZoneMember.run('zone_u_alex_coworkers', 'u_sarah', baseTime);
  insertZoneMember.run('zone_u_alex_studio_north', 'u_sarah', baseTime);

  insertZoneMember.run('zone_u_maya_friends', 'u_alex', baseTime);
  insertZoneMember.run('zone_u_maya_friends', 'u_liam', baseTime);

  insertZoneMember.run('zone_u_liam_friends', 'u_alex', baseTime);
  insertZoneMember.run('zone_u_liam_friends', 'u_maya', baseTime);

  insertZoneMember.run('zone_u_elena_family', 'u_alex', baseTime);
  insertZoneMember.run('zone_u_elena_family', 'u_marco', baseTime);

  insertZoneMember.run('zone_u_marco_family', 'u_alex', baseTime);
  insertZoneMember.run('zone_u_marco_family', 'u_elena', baseTime);

  insertZoneMember.run('zone_u_sarah_coworkers', 'u_alex', baseTime);

  const insertPost = db.prepare(`
    INSERT INTO posts (id, author_id, content, image_url, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertPostZone = db.prepare(`
    INSERT INTO post_zones (post_id, zone_id)
    VALUES (?, ?)
  `);

  insertPost.run(
    'p_maya_rooftop',
    'u_maya',
    'Golden hour on the rooftop before we all lost our voices laughing. Zero phones on the table after this shot — best Friday night in months.',
    '/demo/friends-rooftop.jpg',
    now - 1000 * 60 * 15
  );
  insertPostZone.run('p_maya_rooftop', 'zone_u_maya_friends');

  insertPost.run(
    'p_elena_brunch',
    'u_elena',
    'Sunday family brunch is ready! Pull-apart sourdough just came out of the oven and Dad already stole two croissants. Come hungry at noon.',
    '/demo/family-brunch.jpg',
    now - 1000 * 60 * 28
  );
  insertPostZone.run('p_elena_brunch', 'zone_u_elena_family');

  insertPost.run(
    'p_alex_friends_only',
    'u_alex',
    'Thinking of booking that cabin up north for next weekend — who is actually in if I grab the 4-bedroom place tonight?',
    null,
    now - 1000 * 60 * 75
  );
  insertPostZone.run('p_alex_friends_only', 'zone_u_alex_friends');

  insertPost.run(
    'p_sarah_work',
    'u_sarah',
    'We officially shipped the v2 typography overhaul ahead of schedule. Taking a real offline weekend — see you on Monday!',
    null,
    now - 1000 * 60 * 120
  );
  insertPostZone.run('p_sarah_work', 'zone_u_sarah_coworkers');

  insertPost.run(
    'p_liam_vinyl',
    'u_liam',
    'Found an original 1977 pressing at the flea market crate dig this morning. Spinning it at 7pm if anyone wants to swing by.',
    null,
    now - 1000 * 60 * 240
  );
  insertPostZone.run('p_liam_vinyl', 'zone_u_liam_friends');

  insertPost.run(
    'p_marco_family',
    'u_marco',
    'Passed my final studio structural critique! Bringing cannoli to Mom’s tomorrow to celebrate.',
    null,
    now - 1000 * 60 * 360
  );
  insertPostZone.run('p_marco_family', 'zone_u_marco_family');

  const insertComment = db.prepare(`
    INSERT INTO post_comments (id, post_id, author_id, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertComment.run(
    'c_1',
    'p_maya_rooftop',
    'u_liam',
    'That French press saved my life at 8pm. Next Friday same spot!',
    now - 1000 * 60 * 10
  );
  insertComment.run(
    'c_2',
    'p_elena_brunch',
    'u_marco',
    'Save one pain au chocolat for me, leaving in 10 mins!',
    now - 1000 * 60 * 20
  );

  const insertReaction = db.prepare(`
    INSERT INTO post_reactions (post_id, user_id, emoji, created_at)
    VALUES (?, ?, ?, ?)
  `);
  insertReaction.run('p_maya_rooftop', 'u_liam', '🔥', now - 1000 * 60 * 12);
  insertReaction.run('p_elena_brunch', 'u_marco', '❤️', now - 1000 * 60 * 22);
}

function seedChatsIfEmpty(db: DatabaseSync) {
  const countRow = db.prepare('SELECT COUNT(*) as c FROM chat_threads').get() as { c: number };
  if (countRow.c > 0) return;

  const now = Date.now();
  const insertThread = db.prepare(`
    INSERT INTO chat_threads (id, name, is_group, avatar_color, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertParticipant = db.prepare(`
    INSERT INTO chat_participants (thread_id, user_id)
    VALUES (?, ?)
  `);
  const insertMsg = db.prepare(`
    INSERT INTO chat_messages (id, thread_id, sender_id, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  // 1. Friends Group Chat
  insertThread.run('chat_friends_group', 'Friends Crew', 1, '#D97706', now - 1000 * 60 * 60 * 24);
  for (const uid of ['u_alex', 'u_maya', 'u_liam']) {
    insertParticipant.run('chat_friends_group', uid);
  }
  insertMsg.run('m_fg_1', 'chat_friends_group', 'u_maya', 'Still recovering from Friday rooftop coffee at 9pm 😂', now - 1000 * 60 * 45);
  insertMsg.run('m_fg_2', 'chat_friends_group', 'u_liam', 'I told you that second French press was dangerous!', now - 1000 * 60 * 42);
  insertMsg.run('m_fg_3', 'chat_friends_group', 'u_alex', 'Worth it though. Are we booking the cabin for next weekend?', now - 1000 * 60 * 12);

  // 2. Family Sunday Table Group Chat
  insertThread.run('chat_family_group', 'Family Sunday Table', 1, '#2A7B5C', now - 1000 * 60 * 60 * 24);
  for (const uid of ['u_alex', 'u_elena', 'u_marco']) {
    insertParticipant.run('chat_family_group', uid);
  }
  insertMsg.run('m_fam_1', 'chat_family_group', 'u_elena', 'Sourdough just came out of the oven! Come hungry at noon.', now - 1000 * 60 * 30);
  insertMsg.run('m_fam_2', 'chat_family_group', 'u_marco', 'Bringing cannoli from the bakery on 4th!', now - 1000 * 60 * 25);

  // 3. Direct Chat: Maya Lin
  insertThread.run('chat_dm_maya', 'Maya Lin', 0, '#E07A5F', now - 1000 * 60 * 60 * 12);
  insertParticipant.run('chat_dm_maya', 'u_alex');
  insertParticipant.run('chat_dm_maya', 'u_maya');
  insertMsg.run('m_maya_1', 'chat_dm_maya', 'u_maya', 'Hey! Did you get the film scans back from the lab yet?', now - 1000 * 60 * 18);
  insertMsg.run('m_maya_2', 'chat_dm_maya', 'u_alex', 'Just uploaded the rooftop one to our Friends zone!', now - 1000 * 60 * 15);

  // 4. Direct Chat: Liam O'Connor
  insertThread.run('chat_dm_liam', 'Liam O’Connor', 0, '#D48C46', now - 1000 * 60 * 60 * 12);
  insertParticipant.run('chat_dm_liam', 'u_alex');
  insertParticipant.run('chat_dm_liam', 'u_liam');
  insertMsg.run('m_liam_1', 'chat_dm_liam', 'u_liam', 'Bringing the 1977 vinyl record over tonight if you’re around.', now - 1000 * 60 * 50);

  // 5. Direct Chat: Elena Rivera (Mom)
  insertThread.run('chat_dm_elena', 'Elena Rivera', 0, '#2A7B5C', now - 1000 * 60 * 60 * 12);
  insertParticipant.run('chat_dm_elena', 'u_alex');
  insertParticipant.run('chat_dm_elena', 'u_elena');
  insertMsg.run('m_elena_1', 'chat_dm_elena', 'u_elena', 'Don’t forget to grab extra olive oil on your way over!', now - 1000 * 60 * 65);

  // 6. Direct Chat: Sarah Jenkins
  insertThread.run('chat_dm_sarah', 'Sarah Jenkins', 0, '#2E6F95', now - 1000 * 60 * 60 * 12);
  insertParticipant.run('chat_dm_sarah', 'u_alex');
  insertParticipant.run('chat_dm_sarah', 'u_sarah');
  insertMsg.run('m_sarah_1', 'chat_dm_sarah', 'u_sarah', 'Great job on the sprint launch today. Have a restful weekend!', now - 1000 * 60 * 110);
}

function ensureSearchAndSubZoneSeed(db: DatabaseSync) {
  const hasNoah = db.prepare('SELECT 1 FROM users WHERE id = ?').get('u_noah');
  const now = Date.now();
  const pw = hashPassword('zoned123');
  const baseTime = now - 1000 * 60 * 60 * 24 * 4;

  if (!hasNoah) {
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (id, username, display_name, bio, avatar_color, password_hash, last_seen_post_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const extraUsers = [
      {
        id: 'u_noah',
        username: 'noah_climb',
        display_name: 'Noah Patel',
        bio: 'Bouldering & specialty coffee.',
        avatar_color: '#B5654D',
      },
      {
        id: 'u_sofia',
        username: 'sofia_arch',
        display_name: 'Sofia Rossi',
        bio: 'Architecture studio & urban sketching.',
        avatar_color: '#4D8B74',
      },
      {
        id: 'u_lucas',
        username: 'lucas_dev',
        display_name: 'Lucas Meyer',
        bio: 'Frontend engineer @ Studio North.',
        avatar_color: '#467599',
      },
    ];
    for (const u of extraUsers) {
      insertUser.run(u.id, u.username, u.display_name, u.bio, u.avatar_color, pw, now, baseTime);
    }

    const insertFollow = db.prepare(
      'INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)'
    );
    const addMutual = (u1: string, u2: string) => {
      insertFollow.run(u1, u2, baseTime);
      insertFollow.run(u2, u1, baseTime);
    };

    addMutual('u_noah', 'u_maya');
    addMutual('u_noah', 'u_liam');
    addMutual('u_noah', 'u_marco');
    addMutual('u_sofia', 'u_marco');
    addMutual('u_sofia', 'u_elena');
    addMutual('u_lucas', 'u_sarah');
    addMutual('u_david', 'u_sarah');
    addMutual('u_david', 'u_maya');
  }

  // Ensure example branched sub-zone exists
  const hasSubZone = db
    .prepare('SELECT 1 FROM zones WHERE id = ?')
    .get('zone_u_alex_studio_north');
  if (!hasSubZone) {
    db.prepare(
      `INSERT OR IGNORE INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'zone_u_alex_studio_north',
      'u_alex',
      'Studio North',
      'studio-north',
      'sky',
      'Product & design team at Studio North',
      'zone_u_alex_coworkers',
      baseTime
    );
    db.prepare(
      'INSERT OR IGNORE INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
    ).run('zone_u_alex_studio_north', 'u_sarah', baseTime);
  }
}

function ensureEventsSeed(db: DatabaseSync) {
  const countRow = db.prepare('SELECT COUNT(*) as c FROM zone_events').get() as { c: number };
  if (countRow.c > 0) return;

  const now = Date.now();
  const insertEvent = db.prepare(`
    INSERT INTO zone_events (id, creator_id, title, event_date, location, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertEventZone = db.prepare(`
    INSERT INTO zone_event_zones (event_id, zone_id)
    VALUES (?, ?)
  `);
  const insertRsvp = db.prepare(`
    INSERT INTO zone_event_rsvps (event_id, user_id, created_at)
    VALUES (?, ?, ?)
  `);

  // 1. Friends event: Weekend Cabin Trip
  insertEvent.run(
    'ev_friends_cabin',
    'u_alex',
    'Weekend Cabin Trip Up North',
    'Fri, Dec 4 · 5:00 PM',
    'Pine Ridge Cabin',
    now - 1000 * 60 * 60 * 3
  );
  insertEventZone.run('ev_friends_cabin', 'zone_u_alex_friends');
  insertRsvp.run('ev_friends_cabin', 'u_alex', now);
  insertRsvp.run('ev_friends_cabin', 'u_maya', now);
  insertRsvp.run('ev_friends_cabin', 'u_liam', now);

  // 2. Friends event from Maya: Rooftop Espresso & Film Night
  insertEvent.run(
    'ev_maya_rooftop',
    'u_maya',
    'Rooftop Espresso & Film Screening',
    'Sat, Dec 5 · 7:30 PM',
    'Maya’s Rooftop',
    now - 1000 * 60 * 60 * 2
  );
  insertEventZone.run('ev_maya_rooftop', 'zone_u_maya_friends');
  insertRsvp.run('ev_maya_rooftop', 'u_maya', now);
  insertRsvp.run('ev_maya_rooftop', 'u_alex', now);

  // 3. Family event: Sunday Family Brunch
  insertEvent.run(
    'ev_family_brunch',
    'u_elena',
    'Sunday Sourdough Family Brunch',
    'Sun, Dec 6 · 12:00 PM',
    'Mom & Dad’s House',
    now - 1000 * 60 * 60 * 5
  );
  insertEventZone.run('ev_family_brunch', 'zone_u_elena_family');
  insertRsvp.run('ev_family_brunch', 'u_elena', now);
  insertRsvp.run('ev_family_brunch', 'u_alex', now);
  insertRsvp.run('ev_family_brunch', 'u_marco', now);

  // 4. Coworkers / Studio North event: Design System Retro & Pizza
  insertEvent.run(
    'ev_work_retro',
    'u_alex',
    'Studio North v2 Launch Lunch',
    'Mon, Dec 7 · 12:30 PM',
    'Studio North Courtyard',
    now - 1000 * 60 * 60 * 1
  );
  insertEventZone.run('ev_work_retro', 'zone_u_alex_coworkers');
  insertEventZone.run('ev_work_retro', 'zone_u_alex_studio_north');
  insertRsvp.run('ev_work_retro', 'u_alex', now);
  insertRsvp.run('ev_work_retro', 'u_sarah', now);
}

function ensureMajkoliUserSeed(db: DatabaseSync) {
  const now = Date.now();
  const pw123 = hashPassword('123');
  const existing = db
    .prepare('SELECT id FROM users WHERE LOWER(username) = ?')
    .get('majkoli') as { id: string } | undefined;

  if (existing) {
    db.prepare('UPDATE users SET password_hash = ?, last_seen_post_at = MAX(last_seen_post_at, ?) WHERE id = ?').run(
      pw123,
      now,
      existing.id
    );
    return;
  }

  const userId = 'u_majkoli';
  db.prepare(
    `INSERT INTO users (id, username, email, display_name, bio, avatar_color, password_hash, last_seen_post_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    'majkoli',
    'majkoli@zoned.app',
    'Majkoli',
    'Keeping friends, family & work in their own lanes.',
    '#D95D39',
    pw123,
    now,
    now - 1000 * 60 * 60 * 24
  );

  createDefaultZonesForUser(db, userId, now - 1000 * 60 * 60 * 24);

  // Add Studio North branched sub-zone under Coworkers
  db.prepare(
    `INSERT OR IGNORE INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `zone_${userId}_studio_north`,
    userId,
    'Studio North',
    'studio-north',
    'sky',
    'Product & design team at Studio North',
    `zone_${userId}_coworkers`,
    now - 1000 * 60 * 60 * 12
  );

  // Add mutual connections with Maya, Liam, Elena, Marco, Sarah + incoming request from Chloe
  const insertFollow = db.prepare(
    'INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)'
  );
  for (const mId of ['u_maya', 'u_liam', 'u_elena', 'u_marco', 'u_sarah']) {
    insertFollow.run(userId, mId, now - 1000 * 60 * 60 * 20);
    insertFollow.run(mId, userId, now - 1000 * 60 * 60 * 20);
  }
  insertFollow.run('u_chloe', userId, now - 1000 * 60 * 30);

  // Assign mutuals to Majkoli's zones and add Majkoli to their zones so posts & events appear in feed
  const insertMember = db.prepare(
    'INSERT OR IGNORE INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
  );
  insertMember.run(`zone_${userId}_friends`, 'u_maya', now);
  insertMember.run(`zone_${userId}_friends`, 'u_liam', now);
  insertMember.run(`zone_${userId}_family`, 'u_elena', now);
  insertMember.run(`zone_${userId}_family`, 'u_marco', now);
  insertMember.run(`zone_${userId}_coworkers`, 'u_sarah', now);
  insertMember.run(`zone_${userId}_studio_north`, 'u_sarah', now);

  insertMember.run('zone_u_maya_friends', userId, now);
  insertMember.run('zone_u_liam_friends', userId, now);
  insertMember.run('zone_u_elena_family', userId, now);
  insertMember.run('zone_u_marco_family', userId, now);
  insertMember.run('zone_u_sarah_coworkers', userId, now);

  // Add Majkoli to the group chats
  const insertParticipant = db.prepare(
    'INSERT OR IGNORE INTO chat_participants (thread_id, user_id) VALUES (?, ?)'
  );
  insertParticipant.run('chat_friends_group', userId);
  insertParticipant.run('chat_family_group', userId);
}



