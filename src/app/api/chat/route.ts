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

      if (!threadId || !content) {
        return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
      }

      const isParticipant = db
        .prepare('SELECT 1 FROM chat_participants WHERE thread_id = ? AND user_id = ?')
        .get(threadId, user.id);

      if (!isParticipant) {
        return NextResponse.json({ error: 'Not a participant in this chat' }, { status: 403 });
      }

      const msgId = `msg_${user.id}_${now.toString(36)}`;
      db.prepare(
        `INSERT INTO chat_messages (id, thread_id, sender_id, content, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(msgId, threadId, user.id, content, now);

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

    return NextResponse.json({ error: 'Unknown chat action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Chat action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
