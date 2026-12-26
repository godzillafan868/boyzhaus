# Boyzhaus+

The site at https://theboyzhaus.com. GitHub Pages builds it with Jekyll each time the published branch is pushed.

## Add a video

Create a file in `_videos/`. Its name becomes the address, so `ginger-beer.md` is at `/watch/ginger-beer/`.

```yaml
---
title: "Ginger Beer Review"
youtube: "BGDjFBTj4I0"
category: Peter Reviews
date: 2026-12-25
length: "13:07"
description: "Optional. Shown under the player and in link previews."
---
```

`youtube` is the part after `v=` in the video's address. Keep the quotes around it and around `title`, `length` and `description`. The video must be public or unlisted, with embedding allowed.

Optional lines:

- `featured: true` puts the video at the top of the home page. Remove it from the old one first.
- `vertical: true` gives a Short a tall player.
- `products: [some-id]` lists products under the video.

## Categories

Type a new category name in a video's file and it gets its own row. To set the order of the rows, edit `_data/categories.yml`.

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
