# Zoned

**Your people. Your zones. Zero noise.**

Zoned is a private, mutuals-only social web app built around **Zones** — custom circles (like Friends, Family, Coworkers, or branched sub-zones) that let you control exactly who sees every post and planned event, with no algorithmic feed or public noise.

## Features

- **Mutuals-Only Network:** Search users, send/accept connection requests, and share only with verified mutual connections.
- **Zones & Shared Mutual Zones:** Organize mutuals into color-coded Zones and nested sub-zones, or create **Shared Mutual Zones** where a group of mutuals shares a single combined feed. Filter your Home feed with the radial **Home** bubble menu, and undo accidental Zone deletions.
- **Posts & Media:** Share text, photos, videos, and optional auto-expiring posts, defaulting to **All** owned zones unless you choose specific zones.
- **Rich Comments & Reactions:** React to posts and comments with emojis, reply in threads, and attach images, videos, or GIFs.
- **Planned Zone Events:** Create, edit, RSVP to, permanently reject, or restore events shared with specific Zones, with attendee lists and undoable deletion.
- **Direct & Group Chats:** Message mutuals one-on-one or create Zone-based group chats with one-click Zone member invites, photo/video/GIF sharing, and message reactions.
- **Bookmarks, Profile & Categorized Settings:** Save posts and events to Bookmarks, edit your profile and manage mutuals from your Profile page, navigate smoothly with Mouse Button 4/5 Back/Forward, and configure **Appearance**, **Notifications**, **Privacy & Safety** (including **Hide from Search**), **Feed & Content**, **Account & Security**, and **Data & Session** from Settings.

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript
- **Database:** Built-in `node:sqlite` (`zoned.sqlite`)
- **Icons:** `lucide-react`

## Getting Started

Requires **Node.js 22+** (for built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You can register a new account from the **Sign Up** tab or sign in with one of the seeded demo accounts (password: `zoned123`).

### Production Build

```bash
npm run build
npm start
```
