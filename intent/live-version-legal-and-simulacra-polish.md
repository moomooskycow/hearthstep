# Live version, legal foundations and player ergonomics

These include the findings from Dark Phaedrus’s v1.0.0 walkthrough (3c721a1d).

1. Overmind Overview can confirm the live release from /api/health, /api/health/ and /version.json. Each reports the same current Hearthstep version and revision without caching. Static fallbacks and release meta tags agree on the version.
2. Hearthstep ships under the MIT license with a root LICENSE and footer access to the standalone policies in legal-privacy-and-terms.
3. Keyboard players see focus, can follow distinct dash and Dive cues and return to Play on closing Help.
4. At 390 px, players can read the HUD and reach the touch controls without covering the fox or blocking Cozy’s Finish run.
5. Cozy explains which Best score counts. A relaxed run leaves competitive records alone.
6. Agents can discover the read-only endpoints from health, OpenAPI 3.1 at /openapi.json and the routes, practice and challenge parameters in /llms.txt. GET and bodyless HEAD work without credentials. Other methods return 405 with Allow set to GET, HEAD.
