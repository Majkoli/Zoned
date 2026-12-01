import { connection } from 'next/server';
import ZonedClient, { type ZonedState } from '@/components/ZonedClient';
import { getCurrentUser, getFullStateForUser } from '@/lib/zoned';
import { getDb } from '@/lib/db';

export default async function HomePage() {
  await connection();
  const user = await getCurrentUser();
  let initialState: ZonedState;

  if (!user) {
    const db = getDb();
    const allAccounts = db
      .prepare(
        'SELECT id, username, display_name, bio, avatar_color FROM users ORDER BY created_at ASC'
      )
      .all() as ZonedState['allAccounts'];
    initialState = { currentUser: null, allAccounts };
  } else {
    initialState = getFullStateForUser(user.id);
  }

  const plainState = JSON.parse(JSON.stringify(initialState)) as ZonedState;
  return <ZonedClient initialState={plainState} />;
}
