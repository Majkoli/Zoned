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
        .prepare('SELECT id, owner_id, is_shared, allow_member_invites FROM zones WHERE id = ?')
        .get(zoneId) as
        | { id: string; owner_id: string; is_shared: number; allow_member_invites: number }
        | undefined;

      if (!zone) {
        return NextResponse.json({ error: 'Zone not found' }, { status: 404 });
      }

      const isOwner = zone.owner_id === user.id;
      const isSharedMemberInviter =
        Boolean(zone.is_shared) &&
        Boolean(zone.allow_member_invites) &&
        Boolean(
          db
            .prepare('SELECT 1 FROM zone_members WHERE zone_id = ? AND member_user_id = ?')
            .get(zoneId, user.id)
        );

      if (!isOwner && !isSharedMemberInviter) {
        return NextResponse.json({ error: 'Zone not found or unauthorized' }, { status: 403 });
      }

      const exists = db
        .prepare('SELECT 1 FROM zone_members WHERE zone_id = ? AND member_user_id = ?')
        .get(zoneId, memberUserId);

      if (exists) {
        if (!isOwner && memberUserId !== user.id) {
          return NextResponse.json(
            { error: 'Only the zone owner can remove other members' },
            { status: 403 }
          );
        }
        db.prepare('DELETE FROM zone_members WHERE zone_id = ? AND member_user_id = ?').run(
          zoneId,
          memberUserId
        );
      } else {
        const targetUser = db
          .prepare('SELECT id, auto_join_shared_zones FROM users WHERE id = ?')
          .get(memberUserId) as { id: string; auto_join_shared_zones: number } | undefined;
        if (!targetUser) {
          return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }
        const isMutual =
          memberUserId === user.id ||
          Boolean(
            db
              .prepare(
                `SELECT 1 FROM follows f1
                 JOIN follows f2 ON f2.follower_id = f1.following_id AND f2.following_id = f1.follower_id
                 WHERE f1.follower_id = ? AND f1.following_id = ?`
              )
              .get(user.id, memberUserId)
          );
        if (!isMutual) {
          return NextResponse.json(
            { error: 'Only mutual connections can be added to a Zone.' },
            { status: 400 }
          );
        }
        if (zone.is_shared && targetUser.auto_join_shared_zones === 0) {
          return NextResponse.json(
            { error: 'This user has disabled automatic Mutual Zone invites.' },
            { status: 400 }
          );
        }
        db.prepare(
          'INSERT INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
        ).run(zoneId, memberUserId, now);
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_member_invites') {
      const zoneId = String(body.zoneId || '').trim();
      const allow = Boolean(body.allowMemberInvites);
      const zone = db
        .prepare('SELECT id FROM zones WHERE id = ? AND owner_id = ?')
        .get(zoneId, user.id);
      if (!zone) {
        return NextResponse.json({ error: 'Zone not found or unauthorized' }, { status: 403 });
      }
      db.prepare('UPDATE zones SET allow_member_invites = ? WHERE id = ? AND owner_id = ?').run(
        allow ? 1 : 0,
        zoneId,
        user.id
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_mute_zone') {
      const zoneId = String(body.zoneId || '').trim();
      if (!zoneId) {
        return NextResponse.json({ error: 'zoneId is required' }, { status: 400 });
      }
      const zoneExists = db.prepare('SELECT id FROM zones WHERE id = ?').get(zoneId);
      if (!zoneExists) {
        return NextResponse.json({ error: 'Zone not found' }, { status: 404 });
      }
      const exists = db
        .prepare('SELECT 1 FROM zone_mutes WHERE user_id = ? AND zone_id = ?')
        .get(user.id, zoneId);
      if (exists) {
        db.prepare('DELETE FROM zone_mutes WHERE user_id = ? AND zone_id = ?').run(
          user.id,
          zoneId
        );
      } else {
        db.prepare('INSERT INTO zone_mutes (user_id, zone_id, created_at) VALUES (?, ?, ?)').run(
          user.id,
          zoneId,
          now
        );
      }
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'create_zone') {
      const name = String(body.name || '').trim();
      const color = String(body.color || 'amber').trim();
      const description = String(body.description || '').trim();
      const parentZoneId = body.parentZoneId ? String(body.parentZoneId).trim() : null;
      const isShared = Boolean(body.isShared);
      const memberIds: string[] = Array.isArray(body.memberIds)
        ? body.memberIds.map((id: unknown) => String(id).trim()).filter(Boolean)
        : [];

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

      db.exec('BEGIN');
      try {
        db.prepare(
          `INSERT INTO zones (id, owner_id, name, slug, color, description, parent_zone_id, is_shared, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, user.id, name, slug || 'custom', resolvedColor, description, parentZoneId, isShared ? 1 : 0, now);

        if (isShared) {
          const insertMember = db.prepare(
            'INSERT OR IGNORE INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
          );
          insertMember.run(id, user.id, now);
          const isMutualStmt = db.prepare(
            `SELECT 1 FROM follows f1
             JOIN follows f2 ON f2.follower_id = f1.following_id AND f2.following_id = f1.follower_id
             WHERE f1.follower_id = ? AND f1.following_id = ?`
          );
          for (const memberId of memberIds) {
            if (memberId !== user.id && isMutualStmt.get(user.id, memberId)) {
              insertMember.run(id, memberId, now);
            }
          }
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'leave_shared_zone') {
      const zoneId = String(body.zoneId || '').trim();
      if (!zoneId) {
        return NextResponse.json({ error: 'zoneId is required' }, { status: 400 });
      }
      const zone = db
        .prepare('SELECT id, owner_id, is_shared FROM zones WHERE id = ?')
        .get(zoneId) as { id: string; owner_id: string; is_shared: number } | undefined;
      if (!zone || !zone.is_shared || zone.owner_id === user.id) {
        return NextResponse.json({ error: 'Cannot leave this zone' }, { status: 400 });
      }
      db.prepare('DELETE FROM zone_members WHERE zone_id = ? AND member_user_id = ?').run(
        zoneId,
        user.id
      );
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'toggle_shared') {
      const zoneId = String(body.zoneId || '').trim();
      const nextShared = Boolean(body.isShared);
      if (!zoneId) {
        return NextResponse.json({ error: 'zoneId is required' }, { status: 400 });
      }
      const zone = db
        .prepare('SELECT id, owner_id FROM zones WHERE id = ? AND owner_id = ?')
        .get(zoneId, user.id) as { id: string; owner_id: string } | undefined;
      if (!zone) {
        return NextResponse.json({ error: 'Zone not found or not owned by you' }, { status: 404 });
      }
      db.exec('BEGIN');
      try {
        db.prepare('UPDATE zones SET is_shared = ? WHERE id = ? AND owner_id = ?').run(
          nextShared ? 1 : 0,
          zoneId,
          user.id
        );
        if (nextShared) {
          db.prepare(
            'INSERT OR IGNORE INTO zone_members (zone_id, member_user_id, created_at) VALUES (?, ?, ?)'
          ).run(zoneId, user.id, now);
        } else {
          db.prepare('DELETE FROM zone_members WHERE zone_id = ? AND member_user_id = ?').run(
            zoneId,
            user.id
          );
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      return NextResponse.json(getFullStateForUser(user.id));
    }

    if (action === 'delete_zone') {
      const zoneId = String(body.zoneId || '');
      const ownedZone = db
        .prepare('SELECT id FROM zones WHERE id = ? AND owner_id = ?')
        .get(zoneId, user.id);
      if (!ownedZone) {
        return NextResponse.json({ error: 'Zone not found or unauthorized' }, { status: 404 });
      }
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
      db.prepare('DELETE FROM zone_mutes WHERE zone_id = ?').run(zoneId);
      db.prepare('DELETE FROM zone_members WHERE zone_id = ?').run(zoneId);
      db.prepare('DELETE FROM post_zones WHERE zone_id = ?').run(zoneId);
      db.prepare('DELETE FROM zone_event_zones WHERE zone_id = ?').run(zoneId);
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
