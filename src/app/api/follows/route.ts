import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser, getFullStateForUser } from '@/lib/zoned';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;
    const db = getDb();
    const now = Date.now();

    if (action === 'follow') {
      let targetUserId: string | undefined = body.targetUserId;

      if (!targetUserId && body.username) {
        const cleanUsername = String(body.username)
          .trim()
          .toLowerCase()
          .replace(/^@/, '');
        const found = db
          .prepare('SELECT id FROM users WHERE LOWER(username) = ?')
          .get(cleanUsername) as { id: string } | undefined;
        if (!found) {
          return NextResponse.json(
            { error: `No user found with username @${cleanUsername}` },
            { status: 404 }
          );
        }
        targetUserId = found.id;
      }

      if (!targetUserId || targetUserId === user.id) {
        return NextResponse.json({ error: 'Invalid target user' }, { status: 400 });
      }

      db.prepare(
        `INSERT OR IGNORE INTO follows (follower_id, following_id, created_at)
         VALUES (?, ?, ?)`
      ).run(user.id, targetUserId, now);

      // Optional: if assignZoneIds was provided when accepting a follow-back request, assign immediately
      if (Array.isArray(body.assignZoneIds) && body.assignZoneIds.length > 0) {
        const insertMember = db.prepare(
          `INSERT OR IGNORE INTO zone_members (zone_id, member_user_id, created_at)
           SELECT id, ?, ? FROM zones WHERE id = ? AND owner_id = ?`
        );
        for (const zId of body.assignZoneIds) {
          insertMember.run(targetUserId, now, String(zId), user.id);
        }
      }

      // If they also follow us (now mutuals), create a direct chat thread if one doesn't exist yet
      const isNowMutual = db
        .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
        .get(targetUserId, user.id);

      if (isNowMutual) {
        const existingDm = db
          .prepare(
            `SELECT ct.id
             FROM chat_threads ct
             JOIN chat_participants cp1 ON cp1.thread_id = ct.id AND cp1.user_id = ?
             JOIN chat_participants cp2 ON cp2.thread_id = ct.id AND cp2.user_id = ?
             WHERE ct.is_group = 0`
          )
          .get(user.id, targetUserId);

        if (!existingDm) {
          const targetUser = db
            .prepare('SELECT display_name, avatar_color FROM users WHERE id = ?')
            .get(targetUserId) as { display_name: string; avatar_color: string } | undefined;
          const dmId = `chat_dm_${user.id}_${targetUserId}`;
          db.prepare(
            `INSERT OR IGNORE INTO chat_threads (id, name, is_group, avatar_color, created_at)
             VALUES (?, ?, 0, ?, ?)`
          ).run(dmId, targetUser?.display_name || 'Direct Chat', targetUser?.avatar_color || '#D95D39', now);
          db.prepare('INSERT OR IGNORE INTO chat_participants (thread_id, user_id) VALUES (?, ?)').run(
            dmId,
            user.id
          );
          db.prepare('INSERT OR IGNORE INTO chat_participants (thread_id, user_id) VALUES (?, ?)').run(
            dmId,
            targetUserId
          );
        }
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'unfollow') {
      const { targetUserId } = body;
      if (!targetUserId) {
        return NextResponse.json({ error: 'Missing targetUserId' }, { status: 400 });
      }

      // Remove follow relationship and also remove each other from private zones so access is cleanly revoked
      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
        user.id,
        targetUserId
      );
      db.prepare(
        `DELETE FROM zone_members
         WHERE member_user_id = ?
           AND zone_id IN (SELECT id FROM zones WHERE owner_id = ?)`
      ).run(targetUserId, user.id);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'decline_request') {
      const { followerUserId } = body;
      if (!followerUserId) {
        return NextResponse.json({ error: 'Missing followerUserId' }, { status: 400 });
      }

      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
        followerUserId,
        user.id
      );

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'remove_mutual') {
      const targetUserId = String(body.targetUserId || '');
      if (!targetUserId) {
        return NextResponse.json({ error: 'Missing targetUserId' }, { status: 400 });
      }

      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
        user.id,
        targetUserId
      );
      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
        targetUserId,
        user.id
      );
      db.prepare(
        `DELETE FROM zone_members
         WHERE member_user_id = ?
           AND zone_id IN (SELECT id FROM zones WHERE owner_id = ?)`
      ).run(targetUserId, user.id);
      db.prepare(
        `DELETE FROM zone_members
         WHERE member_user_id = ?
           AND zone_id IN (SELECT id FROM zones WHERE owner_id = ?)`
      ).run(user.id, targetUserId);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown follow action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Follow action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
