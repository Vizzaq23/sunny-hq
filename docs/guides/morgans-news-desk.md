# Big News Morgans — flying blimp

Status: implemented as a blimp and imported briefing workspace. On 2026-09-29 the captain switched the recurring collector from Grok Bot to ChatGPT. A daily 8:35 a.m. and Friday 4:35 p.m. local ChatGPT heartbeat are active. ChatGPT can read the signed-in Chrome X For you feed in the current session, and the first new ChatGPT capture was prepared from a bounded sample plus official AI sources. Sunny's local inbox import is described in [the dated decision](../decisions/2026-09-29-morgans-chatgpt-import.md). Automatic Robin/Nami routing and a direct live source connection remain design directions.

## Daily project briefing

Open **new from Morgans** beneath the ship on Home or The Sunny for unread dispatches. Mark read or save a story to clear it from the unread edition. **Back to the Sunny** returns to the original ship view. The full news desk still offers reports, search and capture imports.

**Sources & briefing options → Projects and topics to watch** sets the daily profile’s interests. The local collector runs `node scripts/morgans-topics.cjs` before choosing stories. Explicit topic directions in the briefing chat refine those interests. An isolated preview has its own settings. The collector writes dated captures to Downloads and Sunny imports them when open. Publication dates follow the source calendar; capture times use local time.

## Confirmed presentation and browser

User corrected the visual concept: Morgans operates from a flying blimp above the island, not a ground-level news desk. Use a matching pixel-art blimp with gentle movement, a new-briefing indicator and click-to-open briefings. Respect reduced motion. News-delivery animations must reflect actual new captured items.

Chrome is the user's chosen browser. On 2026-09-12, both X Home (For you) and LinkedIn Feed (For you) were opened successfully in the connected Chrome session and displayed signed-in feed posts. This confirms interactive read access for this session, not an unattended feed connection inside Sunny. No posting, messaging or account changes were performed.

## Outcome

Turn news and opportunities into a short, sourced briefing relevant to Quintin's projects and job search. Morgans has an energetic newspaper-editor personality while separating verified source claims, opinions and suggested actions. A report does not automatically authorize project changes or communications.

## Sources and access

- Personal X and LinkedIn feeds: first verify access in the user's chosen signed-in browser. The current ChatGPT session verified signed-in Chrome X For you on 2026-09-29. A browser session is distinct from an unattended integration inside Sunny. Scheduled runs must mark partial captures and unavailable sources explicitly.
- X's official home timeline requires an approved application and user authentication. It is reverse chronological, so it must not be presented as an exact copy of the For You feed.
- LinkedIn's standard self-service permissions do not provide home-feed reading. No direct LinkedIn or X connector is currently available in this Codex session.
- Public inputs: selected official product updates, repository releases, engineering articles, company career pages and public job listings. Feed sources and project interests should be editable.
- Shared post links or pasted excerpts provide a usable manual input when personal-feed access is unavailable. Preserve attribution and capture time.

## Blimp briefings

1. Project signals: relevant tools, release changes, useful implementations and concrete improvement ideas.
2. Career opportunities: roles filtered by the user's target title, experience and location. Link to the employer listing and distinguish original posting time from discovery time; flag unverified availability.
3. Learning priorities: a small number of skills connected to actual project gaps or target roles.
4. Saved research: searchable sources and dismissed/saved items, with explicit controls to remove saved captures.

Every item carries its source URL, capture time, available publication date, short summary, relevance explanation, suggested next step and verification status. Group duplicate links/stories and prioritize useful evidence over social engagement. Use concise excerpts rather than retaining entire feeds.

## Crew handoff

Morgans gathers signals. Robin verifies claims. Nami helps prioritize. A user-selected **Discuss with Luffy** action opens a bounded mission draft containing the source and proposed outcome. Luffy delegates under the existing execution and review controls. Job applications, outreach and public posts need a separate explicit user request.

## Runtime and cost

Daily and weekly ChatGPT tasks collect bounded briefings from Chrome and official sources. The local Sunny app watches the configured workspace inbox and Downloads while open and scans again on launch. Its import time proves only that a valid file reached Morgans; it does not prove a scheduled feed scan succeeded. Each run must identify source access and write failures. No automatic applications or outreach are authorized.

## Missing input

- Target roles, experience level and location/remote preference for job matching.

## Verified documentation

- X home timeline: https://docs.x.com/x-api/posts/timelines/quickstart/reverse-chron-quickstart
- LinkedIn API permissions: https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access

