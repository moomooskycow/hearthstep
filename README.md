# Hearthstep

[A Christmas rooftop run](https://hearthstep.mistystep.io/) from Misty Step. A little fox races from Belltown through Evergreen Wood to Dawnspire before Christmas morning.

![The snowy village in Hearthstep](public/art/card.png)

Tap, click, or press Space to jump. Press again to dash. A cyan frame marks a bell within reach. Dash when the frame turns gold for 150 extra points. Ring the bell to bounce and regain your dash. Link three bells in the air to start a rush that pulls in double-value stars and smashes coal. **One missed roof ends Play or Daily Run**, even during a rush. Hearts absorb coal hits and failed wyrm encounters. You can still dash to clear a gap while there’s time. Escape or P pauses.

## Delivery night

In Play and Cozy, press **↓** or **S** or tap the gift button to dive. At a glowing green chimney you deliver a gift, light the windows and spring back into the air. A free dive can also stomp a coal sprite.

- **Take the safe delivery** to fill the sleigh meter. The first three deliveries launch a sleigh. Tap to climb, use Down to dip, and catch all three wreaths for a heart and 750 extra points. Later flights take four and then five homes. Cozy always takes three.
- **Fly past a house** to keep linking bells. Deliver with a chain of five for a 3,500-point bonus, plus 2,000 for each additional bell. Land too soon and the chain ends.
- **Watch for blue arrows** in Evergreen Wood after 240 m. Launch near the edge and dash to the bell above the gap. Each 720 m circuit raises the pace until the fourth lap. Look for longer, two-bell gaps from lap two.
- **Charm the Frost Wyrm** with three gold dashes in 200 m. It arrives after 480 m in Play. Each gold dash lights a bell above the distance gauge. Earn 2,500 points and restore a missing heart if you succeed. Lose one heart if it escapes. The countdown pauses in a sleigh. Later encounters need four and then five gold dashes. [Practice the timing](https://hearthstep.mistystep.io/?practice=wyrm) without changing any records.
- **Visit the Village** to choose a goal. Light twelve houses for a stardust trail. The first six can also be earned in Cozy.

[Race the 21,381-point run](https://hearthstep.mistystep.io/?route=eve000&beat=21381&v=4&ghost=4_kNwB0BoCxB8GoMwBwBxBsEoCgMwBhCsIwO1OgHoNwBwBkCxB8HoOwBxMoGoOwBwBxB8GkOkM0DsIwBlDsNwBwB4DpD4D8H0H0C8BxB) to see the wyrm, or [try a seven-bell delivery under Classic rules](https://hearthstep.mistystep.io/?route=eve001&beat=10961&v=3&ghost=3_kNwB0BoCsGsCsC4GhE0H).

## Modes and records

- **Play** starts a fresh endless route. Retry repeats the route against your best recorded ghost. The trophy button takes you back to your best recorded run, even after a reload. You can hide the ghost from Pause.
- **Daily Run** is a 720 m sprint on the same course for everyone, changing at midnight UTC. Hunt nine presents for the Aurora scarf. Finds carry over between attempts on the same day’s course. A low gift may mean skipping a bell.
- **Cozy** slows the pace, rescues you after every fall and still earns scarves. Choose Finish run from Pause.
- **Copy link** or **Copy race link** copies a route, score and compact input replay. A friend can race your ghost with no account. Overlong runs share the course and target alone. Older links open as Classic races with original rescues and separate scores. Your daily gift finds still carry over from the previous nine-gift game. Comparisons are for fun and scores are unverified.
- Stars unlock scarves automatically. Records, cosmetics and settings live in this browser. Clearing site data resets them.

[Race a nine-gift run](https://hearthstep.mistystep.io/?route=2026-12-17&beat=11675&v=4&ghost=4_oNiCoDyDoDiQsP2QqGqFsDqLyKgC8JmDqH4F0NyDyH8B2CsD8GgIuB0CqD4G0KsOyKuB0CgJmB4CyFgDmF0H8BoHyNuJ8BsCsJwBsHoB6C8G) or read the [playtest notes](PLAYTEST.md).

## Product and verification

[Game promises](intent/) use stable file and number IDs. The [art direction](intent/design/contract.md) can change independently. [Overmind orders](automations/) select the shared foundations and studio-craft packs, reconcile changed promises and check replays on release. Run `python3 scripts/check_coverage.py --list` with Python 3.11+ to check [visitor mappings](automations/simulacra/). Coverage measures planned checks. Record actual walk results separately.

## Development

Serve the static site with `python3 -m http.server 8080 --directory public` and open http://localhost:8080. No build or package install. Use Node 24 and `node --test tests/*.test.mjs` for simulation and replay tests. Use `node tests/night.mjs 120 4` to compare approaches across 120 Play routes. The previous rule sets are available in `node tests/balance.mjs` and `node tests/night.mjs 180 3`. Use `wrangler dev --local` for the Worker and production asset layout. Wrangler stamps the release revision and runs `node scripts/build-assets.mjs` to recreate the generated `dist/` directory from `public/`. Only content-addressed paths under `/static/` get immutable caching. The original URLs stay available. Check the build with `wrangler deploy --dry-run`. Run `wrangler deploy` with the appropriate Cloudflare account to publish the Worker and assets.

The simulation runs at 120 fixed ticks per second independent of display refresh. The route generator and the music and rendering layers share no random state. For changes to physics or generation, update the replay version and its compatibility tests.

## Credits

A ground-up successor to Wrap-It-Up. The original game is preserved in Git at `8822710`. The artwork combines generated title and landscape illustrations with code-drawn animated sprites, weather, lights, rooftops and effects. Music and effects are synthesized in the browser. [Jersey 10](public/art/OFL.txt) is distributed under the SIL Open Font License. Code is MIT licensed.

[Meta Alchemist’s essay on long-lived games](https://x.com/meta_alchemist/status/2133105347426455698) informed the timing, the layered goals and the shared-route challenge.
