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

    if (action === 'create_event') {
      const title = String(body.title || '').trim();
      const eventDate = String(body.eventDate || '').trim();
      const location = String(body.location || '').trim();
      const description = String(body.description || '').trim();
      const zoneIds: string[] = Array.isArray(body.zoneIds) ? body.zoneIds.map(String) : [];

      if (!title || !eventDate) {
        return NextResponse.json({ error: 'Event title and date/time are required.' }, { status: 400 });
      }

      if (zoneIds.length === 0) {
        return NextResponse.json({ error: 'Select at least one Zone for this event.' }, { status: 400 });
      }

      const eventId = `ev_${user.id}_${now.toString(36)}`;
      db.prepare(
        `INSERT INTO zone_events (id, creator_id, title, event_date, location, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(eventId, user.id, title, eventDate, location, description, now);

      const insertEventZone = db.prepare(
        `INSERT INTO zone_event_zones (event_id, zone_id) VALUES (?, ?)`
      );
      for (const zId of zoneIds) {
        insertEventZone.run(eventId, zId);
      }

      db.prepare(
        `INSERT OR IGNORE INTO zone_event_rsvps (event_id, user_id, created_at) VALUES (?, ?, ?)`
      ).run(eventId, user.id, now);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_rsvp') {
      const eventId = String(body.eventId || '');
      const eventExists = db.prepare('SELECT id FROM zone_events WHERE id = ?').get(eventId);
      if (!eventExists) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      const existing = db
        .prepare('SELECT 1 FROM zone_event_rsvps WHERE event_id = ? AND user_id = ?')
        .get(eventId, user.id);

      if (existing) {
        db.prepare('DELETE FROM zone_event_rsvps WHERE event_id = ? AND user_id = ?').run(
          eventId,
          user.id
        );
      } else {
        db.prepare(
          'INSERT INTO zone_event_rsvps (event_id, user_id, created_at) VALUES (?, ?, ?)'
        ).run(eventId, user.id, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'update_event') {
      const eventId = String(body.eventId || '');
      const title = String(body.title || '').trim();
      const eventDate = String(body.eventDate || '').trim();
      const location = String(body.location || '').trim();
      const description = String(body.description || '').trim();
      const zoneIds: string[] = Array.isArray(body.zoneIds) ? body.zoneIds.map(String) : [];

      if (!title || !eventDate) {
        return NextResponse.json({ error: 'Event title and date/time are required.' }, { status: 400 });
      }
      if (zoneIds.length === 0) {
        return NextResponse.json({ error: 'Select at least one Zone for this event.' }, { status: 400 });
      }

      const existing = db
        .prepare('SELECT id FROM zone_events WHERE id = ? AND creator_id = ?')
        .get(eventId, user.id);
      if (!existing) {
        return NextResponse.json({ error: 'Event not found or unauthorized.' }, { status: 403 });
      }

      db.prepare(
        `UPDATE zone_events
         SET title = ?, event_date = ?, location = ?, description = ?
         WHERE id = ? AND creator_id = ?`
      ).run(title, eventDate, location, description, eventId, user.id);

      db.prepare('DELETE FROM zone_event_zones WHERE event_id = ?').run(eventId);
      const insertEventZone = db.prepare(
        'INSERT INTO zone_event_zones (event_id, zone_id) VALUES (?, ?)'
      );
      for (const zId of zoneIds) {
        insertEventZone.run(eventId, zId);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'reject_event') {
      const eventId = String(body.eventId || '');
      const eventExists = db.prepare('SELECT id FROM zone_events WHERE id = ?').get(eventId);
      if (!eventExists) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      db.prepare(
        'INSERT OR IGNORE INTO zone_event_rejections (event_id, user_id, created_at) VALUES (?, ?, ?)'
      ).run(eventId, user.id, now);
      db.prepare('DELETE FROM zone_event_rsvps WHERE event_id = ? AND user_id = ?').run(
        eventId,
        user.id
      );
      db.prepare(
        "DELETE FROM user_bookmarks WHERE user_id = ? AND item_type = 'event' AND item_id = ?"
      ).run(user.id, eventId);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'restore_event') {
      const eventId = String(body.eventId || '');
      db.prepare('DELETE FROM zone_event_rejections WHERE event_id = ? AND user_id = ?').run(
        eventId,
        user.id
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_event') {
      const eventId = String(body.eventId || '');
      const existing = db
        .prepare('SELECT id FROM zone_events WHERE id = ? AND creator_id = ?')
        .get(eventId, user.id);
      if (!existing) {
        return NextResponse.json({ error: 'Event not found or unauthorized.' }, { status: 403 });
      }
      db.prepare("DELETE FROM user_bookmarks WHERE item_type = 'event' AND item_id = ?").run(
        eventId
      );
      db.prepare('DELETE FROM zone_event_rsvps WHERE event_id = ?').run(eventId);
      db.prepare('DELETE FROM zone_event_rejections WHERE event_id = ?').run(eventId);
      db.prepare('DELETE FROM zone_event_zones WHERE event_id = ?').run(eventId);
      db.prepare('DELETE FROM zone_events WHERE id = ? AND creator_id = ?').run(eventId, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown event action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Event operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
