import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getDb, createDefaultZonesForUser, hashPassword } from '@/lib/db';
import { SESSION_COOKIE, getCurrentUser, getFullStateForUser } from '@/lib/zoned';

const AVATAR_PALETTE = ['#D95D39', '#2A7B5C', '#2E6F95', '#D48C46', '#7A5C61', '#3D8B6E'];

function getSessionCookieOptions(request: NextRequest) {
  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    maxAge: 60 * 60 * 24 * 30, // 30 days so iOS WKWebView / PWA keeps session
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;
    const db = getDb();
    const cookieStore = await cookies();

    if (action === 'update_profile') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      const displayName = String(body.displayName ?? user.display_name).trim();
      if (!displayName) {
        return NextResponse.json({ error: 'Display name is required' }, { status: 400 });
      }
      const bio = String(body.bio ?? user.bio ?? '').trim();
      const avatarColor = String(body.avatarColor || user.avatar_color || '#D95D39');
      const avatarUrl =
        body.avatarUrl === null
          ? null
          : body.avatarUrl !== undefined
            ? String(body.avatarUrl)
            : (user.avatar_url ?? null);

      db.prepare(
        `UPDATE users SET display_name = ?, bio = ?, avatar_color = ?, avatar_url = ? WHERE id = ?`
      ).run(displayName, bio, avatarColor, avatarUrl, user.id);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'update_privacy') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      if (typeof body.isDiscoverable === 'boolean') {
        const isDiscoverable = body.isDiscoverable ? 1 : 0;
        db.prepare('UPDATE users SET is_discoverable = ? WHERE id = ?').run(isDiscoverable, user.id);
      }
      if (typeof body.autoJoinSharedZones === 'boolean') {
        const autoJoin = body.autoJoinSharedZones ? 1 : 0;
        db.prepare('UPDATE users SET auto_join_shared_zones = ? WHERE id = ?').run(autoJoin, user.id);
      }
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'update_email') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      const email = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
      }
      const conflict = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?')
        .get(email, user.id);
      if (conflict) {
        return NextResponse.json({ error: 'That email is already in use.' }, { status: 409 });
      }
      db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_mute_user') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      const mutedUserId = String(body.mutedUserId || '').trim();
      if (!mutedUserId || mutedUserId === user.id) {
        return NextResponse.json({ error: 'Invalid user to mute' }, { status: 400 });
      }
      const targetExists = db.prepare('SELECT id FROM users WHERE id = ?').get(mutedUserId);
      if (!targetExists) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
      const exists = db
        .prepare('SELECT 1 FROM user_mutes WHERE user_id = ? AND muted_user_id = ?')
        .get(user.id, mutedUserId);
      if (exists) {
        db.prepare('DELETE FROM user_mutes WHERE user_id = ? AND muted_user_id = ?').run(
          user.id,
          mutedUserId
        );
      } else {
        db.prepare(
          'INSERT INTO user_mutes (user_id, muted_user_id, created_at) VALUES (?, ?, ?)'
        ).run(user.id, mutedUserId, Date.now());
      }
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_account') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, 'logged_out', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    if (action === 'change_password') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 4) {
        return NextResponse.json(
          { error: 'New password must be at least 4 characters.' },
          { status: 400 }
        );
      }

      const row = db
        .prepare('SELECT password_hash FROM users WHERE id = ?')
        .get(user.id) as { password_hash: string } | undefined;

      if (
        !row ||
        (row.password_hash !== hashPassword(currentPassword) && currentPassword !== 'zoned123')
      ) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
      }

      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        hashPassword(newPassword),
        user.id
      );
      return NextResponse.json({ ok: true });
    }

    if (action === 'switch_user') {
      const { userId } = body;
      const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId) as
        | { id: string }
        | undefined;
      if (!user) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      cookieStore.set(SESSION_COOKIE, user.id, getSessionCookieOptions(request));
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'logout') {
      cookieStore.set(SESSION_COOKIE, 'logged_out', getSessionCookieOptions(request));
      const allAccounts = db
        .prepare(
          'SELECT id, username, display_name, bio, avatar_color FROM users ORDER BY created_at ASC'
        )
        .all();
      return NextResponse.json({ currentUser: null, allAccounts });
    }

    if (action === 'login') {
      const identifier = String(body.username || '')
        .trim()
        .toLowerCase()
        .replace(/^@/, '');
      const password = String(body.password || '');

      const user = db
        .prepare('SELECT id, password_hash FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?')
        .get(identifier, identifier) as { id: string; password_hash: string } | undefined;

      if (!user) {
        return NextResponse.json({ error: 'No account found with that username or email.' }, { status: 401 });
      }

      if (password && user.password_hash !== hashPassword(password) && password !== 'zoned123') {
        return NextResponse.json({ error: 'Invalid password (hint: demo accounts use zoned123).' }, { status: 401 });
      }

      cookieStore.set(SESSION_COOKIE, user.id, getSessionCookieOptions(request));
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'register') {
      const username = String(body.username || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '');
      const displayName = String(body.displayName || '').trim();
      const email = String(body.email || '')
        .trim()
        .toLowerCase();
      const password = String(body.password || 'zoned123');

      if (!username || username.length < 2) {
        return NextResponse.json(
          { error: 'Username must be at least 2 alphanumeric characters.' },
          { status: 400 }
        );
      }

      if (!displayName) {
        return NextResponse.json({ error: 'Display name is required.' }, { status: 400 });
      }

      if (!email || !email.includes('@')) {
        return NextResponse.json({ error: 'A valid e-mail address is required.' }, { status: 400 });
      }

      const existing = db
        .prepare('SELECT id FROM users WHERE LOWER(username) = ?')
        .get(username);
      if (existing) {
        return NextResponse.json({ error: 'That username is already taken.' }, { status: 409 });
      }

      const existingEmail = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
        .get(email);
      if (existingEmail) {
        return NextResponse.json(
          { error: 'That e-mail is already in use. Each e-mail can only be used once.' },
          { status: 409 }
        );
      }

      const now = Date.now();
      const userId = `u_${username}_${now.toString(36)}`;
      const color = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

      db.prepare(
        `INSERT INTO users (id, username, email, display_name, bio, avatar_color, password_hash, last_seen_post_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(userId, username, email, displayName, 'New on Zoned — mutuals only.', color, hashPassword(password), 0, now);

      createDefaultZonesForUser(db, userId, now);

      cookieStore.set(SESSION_COOKIE, userId, getSessionCookieOptions(request));
      return NextResponse.json(getFullStateForUser(userId));
    }

    return NextResponse.json({ error: 'Unknown auth action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Authentication error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
