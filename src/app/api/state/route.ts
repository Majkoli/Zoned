import { NextResponse } from 'next/server';
import { getCurrentUser, getFullStateForUser } from '@/lib/zoned';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      const db = getDb();
      const allAccounts = db
        .prepare(
          'SELECT id, username, display_name, bio, avatar_color FROM users ORDER BY created_at ASC'
        )
        .all();
      return NextResponse.json({ currentUser: null, allAccounts });
    }

    const state = getFullStateForUser(user.id);
    return NextResponse.json(state);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load state';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
