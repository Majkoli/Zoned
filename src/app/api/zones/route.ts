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

    if (action === 'toggle_member') {
      const { zoneId, memberUserId } = body;
      const zone = db
        .prepare('SELECT id FROM zones WHERE id = ? AND owner_id = ?')
        .get(zoneId, user.id) as { id: string } | undefined;

      if (!zone) {
        return NextResponse.json({ error: 'Zone not found or unauthorized' }, { status: 403 });
      }

      const exists = db
        .prepare('SELECT 1 FROM zone_members WHERE zone_id = ? AND member_user_id = ?')
        .get(zoneId, memberUserId);

      if (exists) {
        db.prepare('DELETE FROM zone_members WHERE zone_id = ? AND member_user_id = ?').run(
          zoneId,
          memberUserId
        );
      } else {
        db.prepare(
          'INSERT INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
        ).run(zoneId, memberUserId, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'create_zone') {
      const name = String(body.name || '').trim();
      const color = String(body.color || 'amber').trim();
      const description = String(body.description || '').trim();
      const parentZoneId = body.parentZoneId ? String(body.parentZoneId).trim() : null;

      if (!name) {
        return NextResponse.json({ error: 'Zone name is required' }, { status: 400 });
      }

      let resolvedColor = color;
      if (parentZoneId) {
        const parentZone = db
          .prepare('SELECT id, color FROM zones WHERE id = ? AND owner_id = ?')
          .get(parentZoneId, user.id) as { id: string; color: string } | undefined;
        if (!parentZone) {
          return NextResponse.json({ error: 'Parent Zone not found' }, { status: 404 });
        }
        if (!body.color) {
          resolvedColor = parentZone.color;
        }
      }

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const id = `zone_${user.id}_${slug || 'custom'}_${now.toString(36)}`;

      db.prepare(
        `INSERT INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, user.id, name, slug || 'custom', resolvedColor, description, parentZoneId, now);

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_zone') {
      const { zoneId } = body;
      const zoneCount = (
        db
          .prepare('SELECT COUNT(*) as c FROM zones WHERE owner_id = ?')
          .get(user.id) as { c: number }
      ).c;

      if (zoneCount <= 1) {
        return NextResponse.json(
          { error: 'You must keep at least one Zone in your account.' },
          { status: 400 }
        );
      }

      db.prepare('UPDATE zones SET parent_zone_id = NULL WHERE parent_zone_id = ? AND owner_id = ?').run(
        zoneId,
        user.id
      );
      db.prepare('DELETE FROM zones WHERE id = ? AND owner_id = ?').run(zoneId, user.id);
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'update_zone_color' || action === 'update_zone') {
      const zoneId = String(body.zoneId || '').trim();
      const color = body.color ? String(body.color).trim() : null;
      const name = body.name ? String(body.name).trim() : null;
      if (!zoneId) {
        return NextResponse.json({ error: 'zoneId is required' }, { status: 400 });
      }
      if (name && color) {
        const slug =
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'custom';
        db.prepare('UPDATE zones SET name = ?, slug = ?, color = ? WHERE id = ? AND owner_id = ?').run(
          name,
          slug,
          color,
          zoneId,
          user.id
        );
      } else if (name) {
        const slug =
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'custom';
        db.prepare('UPDATE zones SET name = ?, slug = ? WHERE id = ? AND owner_id = ?').run(
          name,
          slug,
          zoneId,
          user.id
        );
      } else if (color) {
        db.prepare('UPDATE zones SET color = ? WHERE id = ? AND owner_id = ?').run(
          color,
          zoneId,
          user.id
        );
      }
      return NextResponse.json(getFullStateForUser(user.id));
    }

    return NextResponse.json({ error: 'Unknown zone action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Zone operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
