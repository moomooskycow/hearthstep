+++
schedule = "daily"
device = "an unauthenticated HTTP client"
verifies = ["live-version-legal-and-simulacra-polish/1", "live-version-legal-and-simulacra-polish/6"]
+++

# Which game is running?

You maintain a directory of playable games. You have the home URL and a release revision. Confirm whether the update arrived and find the link format for starting practice.

## Observer

Fetch /api/health with and without the trailing slash, /version.json, /openapi.json and /llms.txt. Compare GET and HEAD, content types, cache policy, links, schema, release tags on all three pages and deployed SHA. Check the static fallbacks against the release version. Use the local Worker tests for unsupported methods and Allow. Report version drift separately from unreachable routes.
