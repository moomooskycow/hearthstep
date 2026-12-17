# Hearthstep

[A Christmas rooftop run](https://hearthstep.mistystep.io/) from Misty Step. A little fox races from Belltown through Evergreen Wood to Dawnspire before Christmas morning.

![The snowy village in Hearthstep](public/art/card.png)

Tap, click, or press Space to jump. Press again to dash. A cyan frame marks a bell within reach. Ring it to bounce and regain your dash. Chain three bells before landing for a star rush that pulls in stars and doubles their value. Stomp coal or dash through it. Escape or P pauses.

- **Play** starts a fresh endless route. Retry repeats the route.
- **Daily Run** is a 720 m sprint on the same course for everyone, changing at midnight UTC.
- **Cozy** slows the pace, removes the life limit and still earns scarves.
- **Copy race link** copies a route, score and compact input replay. A friend can race your ghost with no account. Overlong runs share the course and target alone. Comparisons are for fun and scores are unverified.
- Stars unlock scarves automatically. Records, cosmetics and settings live in this browser. Clearing site data resets them.

## Development

Serve the static site with `python3 -m http.server 8080 --directory public` and open http://localhost:8080. No build or package install. Use Node 24 and `node --test tests/*.test.mjs` for simulation and replay tests. Run `wrangler deploy` with the appropriate Cloudflare account to publish the static assets.

The simulation runs at 120 fixed ticks per second independent of display refresh. The route generator and the music and rendering layers share no random state. For changes to physics or generation, update the replay version and its compatibility tests.

## Credits

A ground-up successor to Wrap-It-Up. The original game is preserved in Git at `8822710`. The artwork combines generated title and landscape illustrations with code-drawn animated sprites, weather, lights, rooftops and effects. Music and effects are synthesized in the browser. [Jersey 10](public/art/OFL.txt) is distributed under the SIL Open Font License. Code is MIT licensed.

[Meta Alchemist’s essay on long-lived games](https://x.com/meta_alchemist/status/2133105347426455698) informed the timing, the layered goals and the shared-route challenge.
