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

    if (action === 'create_post') {
      const content = String(body.content || '').trim();
      const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
      const videoUrl = body.videoUrl ? String(body.videoUrl) : null;
      const durationHours =
        body.durationHours !== undefined && body.durationHours !== null && body.durationHours !== ''
          ? Number(body.durationHours)
          : null;
      const expiresAt =
        durationHours && !Number.isNaN(durationHours) && durationHours > 0
          ? Math.round(now + durationHours * 3600 * 1000)
          : null;
      const zoneIds: string[] = Array.isArray(body.zoneIds) ? body.zoneIds.map(String) : [];

      if (!content && !imageUrl && !videoUrl) {
        return NextResponse.json({ error: 'Post cannot be empty.' }, { status: 400 });
      }

      // Verify all selected zones belong to the current user or are shared Mutual Zones they belong to
      const validZones = db
        .prepare(
          `SELECT id, owner_id FROM zones
           WHERE owner_id = ?
              OR (is_shared = 1 AND EXISTS (
                SELECT 1 FROM zone_members zm WHERE zm.zone_id = zones.id AND zm.member_user_id = ?
              ))`
        )
        .all(user.id, user.id) as Array<{ id: string; owner_id: string }>;
      const validSet = new Set(validZones.map((z) => z.id));
      const isAllZones = validZones.length === 0 || Boolean(body.allZones);
      const verifiedZoneIds = isAllZones
        ? validZones.filter((z) => z.owner_id === user.id).map((z) => z.id)
        : zoneIds.filter((id) => validSet.has(id));

      if (!isAllZones && verifiedZoneIds.length === 0) {
        return NextResponse.json({ error: 'Select at least one Zone.' }, { status: 400 });
      }

      const postId = `post_${user.id}_${now.toString(36)}`;
      db.prepare(
        `INSERT INTO posts (id, author_id, content, image_url, video_url, expires_at, is_all_zones, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(postId, user.id, content, imageUrl, videoUrl, expiresAt, isAllZones ? 1 : 0, now);

      const insertPostZone = db.prepare(
        `INSERT INTO post_zones (post_id, zone_id) VALUES (?, ?)`
      );
      for (const zId of verifiedZoneIds) {
        insertPostZone.run(postId, zId);
      }

      db.prepare('UPDATE users SET last_seen_post_at = MAX(last_seen_post_at, ?) WHERE id = ?').run(
        now,
        user.id
      );

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_post') {
      const postId = String(body.postId || '');
      const existing = db
        .prepare('SELECT id FROM posts WHERE id = ? AND author_id = ?')
        .get(postId, user.id);
      if (!existing) {
        return NextResponse.json({ error: 'Post not found or not owned by you' }, { status: 404 });
      }
      db.prepare("DELETE FROM user_bookmarks WHERE item_type = 'post' AND item_id = ?").run(
        postId
      );
      db.prepare('DELETE FROM post_reactions WHERE post_id = ?').run(postId);
      db.prepare(
        'DELETE FROM comment_reactions WHERE comment_id IN (SELECT id FROM post_comments WHERE post_id = ?)'
      ).run(postId);
      db.prepare('DELETE FROM post_comments WHERE post_id = ?').run(postId);
      db.prepare('DELETE FROM post_zones WHERE post_id = ?').run(postId);
      db.prepare('DELETE FROM posts WHERE id = ? AND author_id = ?').run(postId, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'update_post') {
      const postId = String(body.postId || '');
      const content = String(body.content || '').trim();
      const existing = db
        .prepare('SELECT id, image_url, video_url FROM posts WHERE id = ? AND author_id = ?')
        .get(postId, user.id) as { id: string; image_url: string | null; video_url: string | null } | undefined;

      if (!existing) {
        return NextResponse.json({ error: 'Post not found or not owned by you' }, { status: 404 });
      }
      if (!content && !existing.image_url && !existing.video_url) {
        return NextResponse.json({ error: 'Post content cannot be empty' }, { status: 400 });
      }

      db.prepare('UPDATE posts SET content = ? WHERE id = ? AND author_id = ?').run(
        content,
        postId,
        user.id
      );

      if (Array.isArray(body.zoneIds)) {
        const validZones = db
          .prepare(
            `SELECT id, owner_id FROM zones
             WHERE owner_id = ?
                OR (is_shared = 1 AND EXISTS (
                  SELECT 1 FROM zone_members zm WHERE zm.zone_id = zones.id AND zm.member_user_id = ?
                ))`
          )
          .all(user.id, user.id) as Array<{ id: string; owner_id: string }>;
        const validSet = new Set(validZones.map((z) => z.id));
        const rawIds: string[] = body.zoneIds.map(String);
        const isAll = rawIds.length === 0;
        const verified = isAll
          ? validZones.filter((z) => z.owner_id === user.id).map((z) => z.id)
          : rawIds.filter((id) => validSet.has(id));
        if (verified.length > 0 || isAll) {
          db.prepare('UPDATE posts SET is_all_zones = ? WHERE id = ? AND author_id = ?').run(
            isAll ? 1 : 0,
            postId,
            user.id
          );
          db.prepare('DELETE FROM post_zones WHERE post_id = ?').run(postId);
          const ins = db.prepare('INSERT OR IGNORE INTO post_zones (post_id, zone_id) VALUES (?, ?)');
          for (const zid of verified) ins.run(postId, zid);
        }
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_reaction') {
      const postId = String(body.postId || '');
      const emoji = String(body.emoji || '❤️');
      const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
      if (!postExists) {
        return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
      }
      const existing = db
        .prepare('SELECT emoji FROM post_reactions WHERE post_id = ? AND user_id = ?')
        .get(postId, user.id) as { emoji: string } | undefined;

      if (existing && existing.emoji === emoji) {
        db.prepare('DELETE FROM post_reactions WHERE post_id = ? AND user_id = ?').run(
          postId,
          user.id
        );
      } else {
        db.prepare(
          `INSERT OR REPLACE INTO post_reactions (post_id, user_id, emoji, created_at)
           VALUES (?, ?, ?, ?)`
        ).run(postId, user.id, emoji, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'add_comment') {
      const postId = String(body.postId || '');
      const content = String(body.content || '').trim();
      const parentCommentId = body.parentCommentId ? String(body.parentCommentId) : null;
      const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
      const videoUrl = body.videoUrl ? String(body.videoUrl) : null;
      const gifUrl = body.gifUrl ? String(body.gifUrl) : null;

      if (!content && !imageUrl && !videoUrl && !gifUrl) {
        return NextResponse.json({ error: 'Comment cannot be empty' }, { status: 400 });
      }

      const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
      if (!postExists) {
        return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
      }

      let validParentId: string | null = null;
      if (parentCommentId) {
        const parentRow = db
          .prepare('SELECT id FROM post_comments WHERE id = ? AND post_id = ?')
          .get(parentCommentId, postId);
        if (parentRow) validParentId = parentCommentId;
      }

      const commentId = `c_${user.id}_${now.toString(36)}`;
      db.prepare(
        `INSERT INTO post_comments (id, post_id, author_id, parent_comment_id, content, image_url, video_url, gif_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(commentId, postId, user.id, validParentId, content, imageUrl, videoUrl, gifUrl, now);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_comment') {
      const commentId = String(body.commentId || '');
      const commentRow = db
        .prepare(
          `SELECT pc.id, pc.author_id, p.author_id as post_author_id
           FROM post_comments pc
           JOIN posts p ON p.id = pc.post_id
           WHERE pc.id = ?`
        )
        .get(commentId) as { id: string; author_id: string; post_author_id: string } | undefined;
      if (!commentRow) {
        return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
      }
      if (commentRow.author_id !== user.id && commentRow.post_author_id !== user.id) {
        return NextResponse.json({ error: 'Not authorized to delete this comment.' }, { status: 403 });
      }
      db.prepare('DELETE FROM comment_reactions WHERE comment_id = ?').run(commentId);
      db.prepare('UPDATE post_comments SET parent_comment_id = NULL WHERE parent_comment_id = ?').run(
        commentId
      );
      db.prepare('DELETE FROM post_comments WHERE id = ?').run(commentId);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_comment_reaction') {
      const commentId = String(body.commentId || '');
      const emoji = String(body.emoji || '❤️');
      const commentExists = db.prepare('SELECT id FROM post_comments WHERE id = ?').get(commentId);
      if (!commentExists) {
        return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
      }
      const existing = db
        .prepare('SELECT emoji FROM comment_reactions WHERE comment_id = ? AND user_id = ?')
        .get(commentId, user.id) as { emoji: string } | undefined;

      if (existing && existing.emoji === emoji) {
        db.prepare('DELETE FROM comment_reactions WHERE comment_id = ? AND user_id = ?').run(
          commentId,
          user.id
        );
      } else {
        db.prepare(
          `INSERT OR REPLACE INTO comment_reactions (comment_id, user_id, emoji, created_at)
           VALUES (?, ?, ?, ?)`
        ).run(commentId, user.id, emoji, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_pin_post') {
      const postId = String(body.postId || '');
      const postRow = db
        .prepare('SELECT id, author_id, is_pinned FROM posts WHERE id = ?')
        .get(postId) as { id: string; author_id: string; is_pinned: number } | undefined;
      if (!postRow) {
        return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
      }
      const isSharedOwner = db
        .prepare(
          `SELECT 1 FROM post_zones pz
           JOIN zones z ON z.id = pz.zone_id
           WHERE pz.post_id = ? AND z.is_shared = 1 AND z.owner_id = ?`
        )
        .get(postId, user.id);
      if (postRow.author_id !== user.id && !isSharedOwner) {
        return NextResponse.json({ error: 'Not authorized to pin this post.' }, { status: 403 });
      }
      db.prepare('UPDATE posts SET is_pinned = ? WHERE id = ?').run(
        postRow.is_pinned ? 0 : 1,
        postId
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'mark_caught_up') {
      db.prepare('UPDATE users SET last_seen_post_at = ? WHERE id = ?').run(now, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown post action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Post operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
