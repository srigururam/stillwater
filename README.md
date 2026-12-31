# Stillwater

A guided breathing library. Serve the docs folder with any static web server. For local use, run `python -m http.server 8765 --bind 127.0.0.1 --directory docs` from this directory and open http://127.0.0.1:8765/.

## Editing the library

Edit docs/exercises.json and reload the app. Each record has a stable id, benefit tags, instructions, measured and reported outcomes, optional personal accounts and sources. Guided entries contain steps with cues and durations in seconds. A rounds value fixes the session length. Other entries link to a guided alternative by id. Keep ids stable across edits so bookmarks continue to work.

## Privacy

The app reads the library and saves favourite ids in browser storage. It has no GitHub credentials, user accounts or write API. Clearing site data removes bookmarks. The optional speech feature uses the browser speech engine. External research links open third-party sites.

The app and library are public at https://srigururam.github.io/stillwater/.

