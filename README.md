# 🎄 NoelTree 3D — Interactive 3D Christmas Tree Decorator

**Global (English) & Turkish (Türkçe)** interactive 3D Christmas tree web app powered 100% by **Cloudflare Workers + Cloudflare D1 + Vite + React + Three.js** (no Supabase required!).

## Features
- **Interactive 3D Tree Studio**: 5 tree themes (Classic Pine, Frosted Nordic, Champagne Gold, Winter Rose, Midnight Aurora), 4 sculpted 3D toppers, 4 twinkling fairy light palettes, 4 winter sky atmospheres (including Aurora Borealis), falling snow, and floating fireflies.
- **3 Decoration Types from Friends**:
  - **Ornaments** (Glass Bauble, Candy Cane, Mini Snowman, Golden Bell, Crystal Heart, Snowflake, Gingerbread, Stocking)
  - **Wrapped Gifts** placed under the tree (Classic Box, Tall Ribbon Box, Round Hatbox, Starlit Parcel)
  - **Letters & Notes** (Wax-Sealed Envelope, Wish Scroll, Starlight Card)
- **Click-to-Place or Auto-Place**: Friends can let the engine auto-balance placement or click directly on any 3D branch / snow spot.
- **Reveal Modes**: Open Anytime, Christmas Day (Dec 25), or New Year's Day (Jan 1).
- **Viral Social Sharing**: X (Twitter), WhatsApp, one-click link copy, dynamic OpenGraph link previews (`/t/:slug`), and a built-in **1080×1920 Instagram Story Card PNG** generator using a live snapshot of your 3D tree.
- **Owner Joy & Moderation**: Heart reactions, thank-you replies, unread indicator glow, owner recovery link (`?key=...`), and moderation delete.

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:5173`. Cloudflare D1 runs locally in SQLite automatically via `@cloudflare/vite-plugin`!

## Deploy to Cloudflare + GitHub (Zero Supabase Needed)
1. Push this repository to GitHub.
2. Create a free Cloudflare D1 database:
   ```bash
   npx wrangler d1 create christmas-tree-db
   ```
3. Copy the returned `database_id` into `wrangler.jsonc` (`d1_databases[0].database_id`).
4. Apply the SQL migration to production D1:
   ```bash
   npm run db:migrate:remote
   ```
5. Connect your GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create → Import a repository** (build command: `npm run build`, deploy command: `npx wrangler deploy`). Every `git push` will auto-deploy!
