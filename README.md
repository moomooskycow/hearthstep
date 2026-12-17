# Hearthstep

[A Christmas rooftop run](https://hearthstep.mistystep.io/) from Misty Step. A little fox races from Belltown through Evergreen Wood to Dawnspire before Christmas morning.

![The snowy village in Hearthstep](public/art/card.png)

Tap, click, or press Space to jump. Press again to dash. A cyan frame marks a bell within reach. Dash when the frame turns gold for 150 extra points. Ring the bell to bounce and regain your dash. Link three bells in the air to start a rush that pulls in double-value stars and smashes coal. Gaps can still cost you a heart. Watch for the last-chance dash cue as you fall. Escape or P pauses.

## Delivery night

In Play and Cozy, press **↓** or **S** or tap the gift button to dive. At a glowing green chimney you deliver a gift, light the windows and spring back into the air. A free dive can also stomp a coal sprite.

- **Take the safe delivery** to fill the sleigh meter. The first three deliveries launch a sleigh. Tap to climb, use Down to dip, and catch all three wreaths for a heart and 750 extra points. Later flights take four and then five homes. Cozy always takes three.
- **Fly past a house** to keep linking bells. Deliver with a chain of five for a 3,500-point bonus, plus 2,000 for each additional bell. Land too soon and the chain ends.
- **Charm the Frost Wyrm** in Play with three perfect dashes after 480 m. The distance counter pauses while flying. The wyrm returns each circuit with a harder challenge.
- **Visit the Village** to choose a goal. Light twelve houses for a stardust trail. The first six can also be earned in Cozy.

[Race a double sleigh flight](https://hearthstep.mistystep.io/?route=m4p4nk&beat=19347&v=3&ghost=3_kNwB0BoCxB8DsC0F8JtE4GgLwBwBxBpGgI0Z5F8E8JgJwBwBxB8GkKwBwBxB0DsJkChC8G4GkIkJkGsE8C9C0MwBwB4DlDsD8B) or [try the seven-bell delivery](https://hearthstep.mistystep.io/?route=eve001&beat=10961&v=3&ghost=3_kNwB0BoCsGsCsC4GhE0H).

## Modes and records

- **Play** starts a fresh endless route. Retry repeats the route against your best recorded ghost. The trophy button takes you back to your best recorded run, even after a reload. You can hide the ghost from Pause.
- **Daily Run** is a 720 m sprint on the same course for everyone, changing at midnight UTC. Hunt nine presents for the Aurora scarf. Finds carry over between attempts on the same day’s course. A low gift may mean skipping a bell.
- **Cozy** slows the pace, removes the life limit and still earns scarves. Choose Finish run from Pause.
- **Copy link** or **Copy race link** copies a route, score and compact input replay. A friend can race your ghost with no account. Overlong runs share the course and target alone. Older links load the original course and physics. Comparisons are for fun and scores are unverified.
- Stars unlock scarves automatically. Records, cosmetics and settings live in this browser. Clearing site data resets them.

[Race a nine-gift run](https://hearthstep.mistystep.io/?route=2026-12-17&beat=11695&v=2&ghost=2_0GhB0B5B0BhI2HrIlD1C2B1FpFgB-EzB1D8C6G5B5DerB2BuDgEXqB1BsDqFmHpFXqBwETsB5CwBzC6De0D5G3EemB2EY2DUtBuD) or read the [playtest notes](PLAYTEST.md).

## Development

Serve the static site with `python3 -m http.server 8080 --directory public` and open http://localhost:8080. No build or package install. Use Node 24 and `node --test tests/*.test.mjs` for simulation and replay tests. Use `node tests/balance.mjs` to compare both Daily versions and `node tests/night.mjs` to compare delivery choices over 180 seeded routes. Run `wrangler deploy` with the appropriate Cloudflare account to publish the static assets.

The simulation runs at 120 fixed ticks per second independent of display refresh. The route generator and the music and rendering layers share no random state. For changes to physics or generation, update the replay version and its compatibility tests.

## Credits

A ground-up successor to Wrap-It-Up. The original game is preserved in Git at `8822710`. The artwork combines generated title and landscape illustrations with code-drawn animated sprites, weather, lights, rooftops and effects. Music and effects are synthesized in the browser. [Jersey 10](public/art/OFL.txt) is distributed under the SIL Open Font License. Code is MIT licensed.

[Meta Alchemist’s essay on long-lived games](https://x.com/meta_alchemist/status/2133105347426455698) informed the timing, the layered goals and the shared-route challenge.
