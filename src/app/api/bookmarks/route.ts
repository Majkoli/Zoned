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

    if (action === 'toggle_bookmark') {
      const itemType = String(body.itemType || '').trim();
      const itemId = String(body.itemId || '').trim();
      if ((itemType !== 'post' && itemType !== 'event') || !itemId) {
        return NextResponse.json(
          { error: 'Valid itemType and itemId are required.' },
          { status: 400 }
        );
      }

      const existing = db
        .prepare(
          'SELECT 1 FROM user_bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?'
        )
        .get(user.id, itemType, itemId);

      if (existing) {
        db.prepare(
          'DELETE FROM user_bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?'
        ).run(user.id, itemType, itemId);
      } else {
        db.prepare(
          'INSERT INTO user_bookmarks (user_id, item_type, item_id, created_at) VALUES (?, ?, ?, ?)'
        ).run(user.id, itemType, itemId, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown bookmark action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Bookmark operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
