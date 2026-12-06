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

    if (action === 'send_message') {
      const threadId = String(body.threadId || '');
      const content = String(body.content || '').trim();
      const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
      const videoUrl = body.videoUrl ? String(body.videoUrl) : null;
      const gifUrl = body.gifUrl ? String(body.gifUrl) : null;

      if (!threadId || (!content && !imageUrl && !videoUrl && !gifUrl)) {
        return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
      }

      const isParticipant = db
        .prepare('SELECT 1 FROM chat_participants WHERE thread_id = ? AND user_id = ?')
        .get(threadId, user.id);

      if (!isParticipant) {
        return NextResponse.json({ error: 'Not a participant in this chat' }, { status: 403 });
      }

      const msgId = `msg_${user.id}_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      db.prepare(
        `INSERT INTO chat_messages (id, thread_id, sender_id, content, image_url, video_url, gif_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(msgId, threadId, user.id, content, imageUrl, videoUrl, gifUrl, now);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_message_reaction') {
      const messageId = String(body.messageId || '');
      const emoji = String(body.emoji || '❤️');

      const msg = db
        .prepare(
          `SELECT cm.id FROM chat_messages cm
           JOIN chat_participants cp ON cp.thread_id = cm.thread_id AND cp.user_id = ?
           WHERE cm.id = ?`
        )
        .get(user.id, messageId);
      if (!msg) {
        return NextResponse.json({ error: 'Message not found' }, { status: 404 });
      }

      const existing = db
        .prepare('SELECT emoji FROM chat_message_reactions WHERE message_id = ? AND user_id = ?')
        .get(messageId, user.id) as { emoji: string } | undefined;

      if (existing && existing.emoji === emoji) {
        db.prepare('DELETE FROM chat_message_reactions WHERE message_id = ? AND user_id = ?').run(
          messageId,
          user.id
        );
      } else {
        db.prepare(
          `INSERT OR REPLACE INTO chat_message_reactions (message_id, user_id, emoji, created_at)
           VALUES (?, ?, ?, ?)`
        ).run(messageId, user.id, emoji, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'create_group') {
      const name = String(body.name || '').trim();
      const memberIds: string[] = Array.isArray(body.memberIds) ? body.memberIds.map(String) : [];

      if (!name) {
        return NextResponse.json({ error: 'Group chat name is required' }, { status: 400 });
      }

      const threadId = `chat_grp_${now.toString(36)}`;
      db.prepare(
        `INSERT INTO chat_threads (id, name, is_group, avatar_color, created_at)
         VALUES (?, ?, 1, ?, ?)`
      ).run(threadId, name, '#D95D39', now);

      const insertPart = db.prepare(
        `INSERT OR IGNORE INTO chat_participants (thread_id, user_id) VALUES (?, ?)`
      );
      insertPart.run(threadId, user.id);
      for (const mId of memberIds) {
        insertPart.run(threadId, mId);
      }

      db.prepare(
        `INSERT INTO chat_messages (id, thread_id, sender_id, content, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(`msg_init_${now.toString(36)}`, threadId, user.id, `Created group "${name}"`, now);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'mark_thread_read') {
      const threadId = String(body.threadId || '');
      if (!threadId) {
        return NextResponse.json({ error: 'threadId is required' }, { status: 400 });
      }
      db.prepare(
        'UPDATE chat_participants SET last_read_at = MAX(last_read_at, ?) WHERE thread_id = ? AND user_id = ?'
      ).run(now, threadId, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'rename_group') {
      const threadId = String(body.threadId || '');
      const name = String(body.name || '').trim();
      if (!threadId || !name) {
        return NextResponse.json({ error: 'Group name is required' }, { status: 400 });
      }
      const isMember = db
        .prepare(
          `SELECT 1 FROM chat_participants cp
           JOIN chat_threads ct ON ct.id = cp.thread_id
           WHERE cp.thread_id = ? AND cp.user_id = ? AND ct.is_group = 1`
        )
        .get(threadId, user.id);
      if (!isMember) {
        return NextResponse.json({ error: 'Not a member of this group chat' }, { status: 403 });
      }
      db.prepare('UPDATE chat_threads SET name = ? WHERE id = ? AND is_group = 1').run(name, threadId);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'add_group_member') {
      const threadId = String(body.threadId || '');
      const memberId = String(body.memberId || '');
      if (!threadId || !memberId) {
        return NextResponse.json({ error: 'threadId and memberId are required' }, { status: 400 });
      }
      const isMember = db
        .prepare(
          `SELECT 1 FROM chat_participants cp
           JOIN chat_threads ct ON ct.id = cp.thread_id
           WHERE cp.thread_id = ? AND cp.user_id = ? AND ct.is_group = 1`
        )
        .get(threadId, user.id);
      if (!isMember) {
        return NextResponse.json({ error: 'Not a member of this group chat' }, { status: 403 });
      }
      const targetExists = db.prepare('SELECT id FROM users WHERE id = ?').get(memberId);
      if (!targetExists) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
      db.prepare('INSERT OR IGNORE INTO chat_participants (thread_id, user_id) VALUES (?, ?)').run(
        threadId,
        memberId
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'leave_group') {
      const threadId = String(body.threadId || '');
      if (!threadId) {
        return NextResponse.json({ error: 'threadId is required' }, { status: 400 });
      }
      db.prepare(
        `DELETE FROM chat_participants
         WHERE thread_id = ? AND user_id = ?
           AND EXISTS (SELECT 1 FROM chat_threads WHERE id = ? AND is_group = 1)`
      ).run(threadId, user.id, threadId);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_message') {
      const messageId = String(body.messageId || '');
      const msg = db
        .prepare('SELECT id FROM chat_messages WHERE id = ? AND sender_id = ?')
        .get(messageId, user.id);
      if (!msg) {
        return NextResponse.json({ error: 'Message not found or unauthorized' }, { status: 404 });
      }
      db.prepare('DELETE FROM chat_message_reactions WHERE message_id = ?').run(messageId);
      db.prepare('DELETE FROM chat_messages WHERE id = ? AND sender_id = ?').run(
        messageId,
        user.id
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown chat action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Chat action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
