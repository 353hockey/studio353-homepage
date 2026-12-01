# Studio 353 homepage

- `preview/` is the working copy, `live/` is what the homepage loads.
- `./promote.sh` copies preview to live if every check passes.
- `hooks/pre-push` blocks publishing if a check fails. After cloning: `git config core.hooksPath hooks`.
- `snippets/` is what gets pasted into the Squarespace code block.

## Adding a project

Needed: which section (and for Music, which part: Short Form or Music Videos), a video link (or an image), title, client or artist, role, year, where a click goes, and where it goes in the order.

1. `node lookup.mjs <Vimeo or YouTube link>` prints the image, whether it is vertical, and a starting title. The title is a file name more often than not, and the year is the upload year: use what the owner gave, and ask if it is missing.
2. Instagram, TikTok and X links have no usable image. Use the Vimeo or YouTube copy for the image and keep the social link as `href`. Owner photos arrive in `photos to add/` (private, not published) or attached in chat. Make a JPG from it (1280px on the long side, under 300 KB) in `images/` (a replacement gets a new file name, or the old one can show for 10 minutes) and set `still` to `https://353hockey.github.io/studio353-homepage/images/<name>.jpg`.
3. Add the line to its section in `preview/projects.js` (for a section with `parts`, inside that part's `projects`), where the owner said. The list order is the page order, and the owner sets it: never reorder on your own, and if they did not say where, ask. Every piece shows as a 4:5 tile, 4 across on desktop, 3 on tablets, 2 on phones, so any order works.
   Music videos use `song` instead of `client`: the line reads "Song – role – year", the song upright.
   Short Form pieces are a whole row instead of a tile: `clips` (up to five `{ loop, href }`, each clip linking to its own post, in the owner's order) and `stats` (e.g. `'1.5M+ views'`, shown as "total views"). Clip files arrive in `photos to add/`; cut each to a 4:5, 480×600 silent loop in `images/`.
4. `node --test test/*.test.mjs`, commit, push. Wait for GitHub Pages, then look at the page: the image loads, is not a black or blurry frame, and the click goes to the right place.
5. Once the homepage runs on `live/`: show the preview first, and after a yes run `./promote.sh`, commit and push.

Editing, reordering ("put X first", "move X after Y", or a whole list), removing and swapping an image are the same: change the line, then steps 4 and 5. "Show me the order": reply with the section's numbered list. Visitors see a change within about a minute.
