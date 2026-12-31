# Stillwater

A guided breathing library. Serve the docs folder with any static web server. For local use, run `python -m http.server 8765 --bind 127.0.0.1 --directory docs` from this directory and open http://127.0.0.1:8765/.

## Editing the library

Edit docs/exercises.json and reload the app. Each record has a stable id, benefit tags, instructions, measured and reported outcomes, optional personal accounts and sources. Guided entries contain steps with cues and durations in seconds. A rounds value fixes the session length. Multi-stage practices use plan.stages. Positive durations advance on a timer. A duration of zero waits for the user or instructor. Companion sessions rely on external guidance or prescribed equipment. Keep ids stable across edits so bookmarks continue to work.

## Privacy

Bookmarks, session history, mood ratings and daily routine choices are stored in browser storage. Use a trusted browser profile. The optional speech feature uses the browser speech engine. External research links open third-party sites.

The public app is at https://srigururam.github.io/stillwater/. Never commit personal progress or credentials here.

## Optional private sync

1. Use a separate private repository named stillwater-progress in your personal account. Initialize it with a README.
2. Create a fine-grained GitHub token for that repository only, with Contents read and write. Choose a short expiry. Do not use a classic or account-wide token.
3. In Progress, choose GitHub sync. Enter the token directly in the app on each device. The token is held in memory until disconnect or reload.
4. While connected, new sessions, ratings and routine edits trigger sync. Use Sync now to pull changes from another device. Bookmarks remain local.

Sync merges unique sessions and keeps the latest edit to each routine slot. The private repository stores plain JSON in progress.json, including previous versions in Git history. Clearing browser storage does not erase remote history. Do not share the private repo. The GitHub Contents API is intended here for small personal histories under 1 MB.
