# Auction Arena

A responsive character auction game with bot play, shared-device pass-and-play, and private online rooms for 2–4 players.

## Run locally

1. Install Node.js 22.13 or newer.
2. Run `npm install`.
3. Optionally copy `.env.local.example` to `.env.local` and set `OPENAI_API_KEY` for AI commentary.
4. Run `npm run dev` and open http://localhost:3000.

For a production build, run `npm run build` followed by `npm start`.

## Private online rooms

Choose match settings on the setup screen, then select **Online private rooms**. Create a room with a name and optional custom code, or join an existing room by code. Share the invite link from the lobby. The host starts the match when all configured seats are occupied.

For players on the same network, start Next.js with `npm run dev -- --hostname 0.0.0.0` and share the host computer's LAN address. For internet play, deploy the app on a publicly reachable Node.js server. All players must use the same deployment. The invite link uses the address currently open in your browser.

Room state is stored in SQLite under `.arena-data/rooms.sqlite`. Set `ARENA_DATA_DIR` to choose a persistent directory. Run on a server with a writable persistent disk. Ephemeral serverless filesystems and multiple independent replicas are unsupported. A browser remembers its seat for reconnection. Leaving a room as host closes it, and a guest leaving returns it to the lobby.

## Game rules

Configure 2–4 teams, an equal budget from $10 to $100,000, 2–8 roster slots, a 5–60 second auction timer, bid increments, and a timer extension. Hidden or visible stats and character categories can also be selected. Players alternate bids or pass. A pass against a leading bid sells the lot. Two passes without a bid skip it. Bids extend the remaining time to at least the configured extension, capped at the auction duration. All-in bids may use a smaller final increment. When it expires, the leading bid wins. Teams with no money or no slots skip bidding. Remaining slots receive free reserve characters when the auction ends. Arena originals supplement smaller character pools in larger matches.

The judge sums each character's average of five simulated stats. The higher team total wins. Equal totals favor the first team. Round commentary compares corresponding roster slots. Win probability is a game estimate derived from the score difference. Character ratings are invented for play and do not represent official rankings or real athlete assessments.

## Architecture and data

The browser runs local games and bot decisions using `lib/arena.ts`. Online games use the same rules on the server, with SQLite storing room state and clients polling for updates. The server advances expired auctions when a room is requested.

Each main category contains 100 entries, and Mixed contains all 500. Available character and fighter portraits are bundled locally under `public/portraits`. Entries without a sourced portrait use an illustrated fallback. They were sourced from Wikipedia and Wikimedia. The game displays local images without requiring an external feed. See `public/portraits/CREDITS.md` for file descriptions and sources. Rights vary by image, including copyrighted character artwork. Review permissions for your intended distribution. Arena originals and reserve characters use illustrated avatars.

The judge computes results deterministically. With `OPENAI_API_KEY` configured, the local judge endpoint can add AI commentary. `OPENAI_MODEL` defaults to `gpt-4o-mini`. Online matches currently use deterministic commentary.

## Checks

Run `npm run typecheck`, `node tests/arena.cjs`, `node tests/characters.cjs`, and `npm run build`.

The older `supabase/schema.sql` belongs to the previous Draft Party prototype and is unused by Auction Arena.



