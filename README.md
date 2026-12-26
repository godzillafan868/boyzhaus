# Boyzhaus+

The site at https://theboyzhaus.com. GitHub Pages builds it with Jekyll each time the published branch is pushed.

## Add videos

Everything on the site is listed in `videos.txt`:

```
# Petey's Thoughts
https://www.youtube.com/watch?v=q099qQ7AFxE
https://www.youtube.com/playlist?list=PLcSgK5KToFqe0AvgRGL7o-nAh__Fsmeph
```

Edit it, then commit and push. You can also edit it right on github.com. GitHub looks up each new video's title, date, length and description, then rebuilds the site. Progress shows on the repo's Actions tab.

- **Move a video:** move its line under another category.
- **Remove a video:** delete its line. This deletes its file in `_videos/`, including any edits you made there.
- **Rename or reorder categories:** edit or move the `#` lines.
- **Change the slideshow:** edit the links under `# Featured`. They must also be listed under a category.

Videos must be public or unlisted, with embedding allowed.

After GitHub updates the site, run `git pull` before you edit on your computer again.

### Change a title or description

Edit the video's file in `_videos/`. Updates never overwrite your wording. Two optional lines:

- `vertical: true` gives a Short a tall player. Links with `/shorts/` in them, and videos under `# Shorts`, get this when they are added.
- `products: [some-id]` lists products under the video.

## Automatic playlists

A playlist link in `videos.txt` is checked every day, so adding a video to the playlist on YouTube adds it to the site. This needs a one-time setup:

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, turn on **YouTube Data API v3**, and create an API key under Credentials. Restrict the key to that API. It is free at this size.
2. In the GitHub repo, go to Settings > Secrets and variables > Actions, and add a secret named `YOUTUBE_API_KEY`. Never put the key in a file here.
3. In Settings > General, set the default branch to the one GitHub Pages publishes. Daily checks only run from the default branch.
4. Add the playlist link to `videos.txt`.

For an instant update, use Actions > Update videos > Run workflow. GitHub pauses daily checks after 60 days without activity in the repo; the same page has a button to turn them back on.

## Run the update on your computer

```
python3 update_videos.py
```

Then commit and push the changes. Playlists need the key here too: `YOUTUBE_API_KEY=your-key python3 update_videos.py`.

## Products and Amazon links

Add products to `_data/products.yml`, which has examples. The Shop link appears in the menu once there is at least one. Put the Amazon Associates tracking ID in `amazon_tag` in `_config.yml`.

Amazon links are labeled as paid links, and pages that show them include Amazon's disclosure. Don't type in Amazon prices or copy Amazon's product photos: their program rules restrict both.

## Preview on your computer

Needs Ruby 3.

```
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.
