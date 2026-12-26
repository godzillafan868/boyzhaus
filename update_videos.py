#!/usr/bin/env python3
"""Update the site's videos from videos.txt.

    python3 update_videos.py

New videos get a file in _videos/. Existing files keep their title and
description, so those can be edited by hand. Videos no longer listed are removed.

Playlists need a free YouTube API key in the YOUTUBE_API_KEY environment
variable. Single videos work without one, though the key is more reliable.
"""
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
API = "https://www.googleapis.com/youtube/v3/"
VIDEO = re.compile(r"(?:[?&]v=|youtu\.be/|/shorts/|/live/|/embed/)([\w-]{11})(?![\w-])")
PLAYLIST = re.compile(r"[?&]list=([\w-]+)")


def warn(message):
    print(("::warning::" if os.environ.get("GITHUB_ACTIONS") else "Warning: ") + message)


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8")


def api(resource, **params):
    params["key"] = os.environ["YOUTUBE_API_KEY"]
    try:
        return json.loads(fetch(API + resource + "?" + urllib.parse.urlencode(params)))
    except urllib.error.HTTPError as error:
        try:
            reason = json.loads(error.read())["error"]["message"]
        except (ValueError, KeyError, TypeError):
            reason = str(error)
        sys.exit(f"YouTube API error ({resource}): {reason}\nNothing was changed.")


def read_list(text):
    """Return (featured links, [(category, [links])]) from videos.txt."""
    featured, categories, links = [], [], None
    for number, line in enumerate(text.splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("//"):
            continue
        if line.startswith("#"):
            name = line.lstrip("#").strip()
            if name.lower() == "featured":
                links = featured
            else:
                links = next((l for n, l in categories if n == name), None)
                if links is None:
                    links = []
                    categories.append((name, links))
        elif links is None:
            sys.exit(f"videos.txt line {number}: put a # Category line above the first link.")
        elif VIDEO.search(line):
            links.append(("video", VIDEO.search(line)[1], "/shorts/" in line))
        elif PLAYLIST.search(line):
            links.append(("playlist", PLAYLIST.search(line)[1], False))
        else:
            sys.exit(f"videos.txt line {number}: not a YouTube video or playlist link: {line}")
    return featured, categories


def playlist_ids(playlist):
    ids, page = [], {}
    while True:
        data = api("playlistItems", part="contentDetails", playlistId=playlist, maxResults=50, **page)
        ids += [item["contentDetails"]["videoId"] for item in data["items"]]
        if "nextPageToken" not in data:
            return ids
        page = {"pageToken": data["nextPageToken"]}


def details_from_api(ids):
    found = {}
    for start in range(0, len(ids), 50):
        data = api("videos", part="snippet,contentDetails", id=",".join(ids[start:start + 50]), maxResults=50)
        for item in data["items"]:
            if item["snippet"].get("liveBroadcastContent", "none") != "none":
                continue  # Upcoming or live right now: picked up once it has finished.
            parts = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", item["contentDetails"].get("duration", ""))
            days, hours, minutes, seconds = (int(x or 0) for x in parts.groups()) if parts else (0, 0, 0, 0)
            found[item["id"]] = {
                "title": item["snippet"]["title"],
                "date": item["snippet"]["publishedAt"][:10],
                "seconds": ((days * 24 + hours) * 60 + minutes) * 60 + seconds,
                "description": item["snippet"]["description"],
            }
    return found


def details_from_page(ids):
    """Without an API key: read each video's public page."""
    found = {}
    for video in ids:
        watch = "https://www.youtube.com/watch?v=" + video
        try:
            title = json.loads(fetch("https://www.youtube.com/oembed?format=json&url=" + watch))["title"]
            page = fetch(watch)
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            warn(f"{watch}: {error}")
            continue
        date = re.search(r'"publishDate":"(\d{4}-\d\d-\d\d)', page)
        seconds = re.search(r'"lengthSeconds":"(\d+)"', page)
        text = re.search(r'"shortDescription":("(?:[^"\\]|\\.)*")', page)
        if date and seconds:
            found[video] = {
                "title": title,
                "date": date[1],
                "seconds": int(seconds[1]),
                "description": json.loads(text[1]) if text else "",
            }
    return found


def short_description(text):
    """The first paragraph with real words in it, without links, emails or hashtags."""
    for paragraph in re.split(r"\n\s*\n", text):
        paragraph = re.sub(r"https?://\S+|\S+@\S+|#\w+", "", paragraph)
        paragraph = " ".join(paragraph.split())
        if re.search(r"\w", paragraph):
            return paragraph if len(paragraph) <= 220 else paragraph[:220].rsplit(" ", 1)[0] + "…"
    return ""


def slugify(title):
    plain = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"['’]", "", plain)).strip("-")[:60].strip("-")


def clock(seconds):
    hours, rest = divmod(seconds, 3600)
    return f"{hours}:{rest // 60:02d}:{rest % 60:02d}" if hours else f"{rest // 60}:{rest % 60:02d}"


def quote(value):
    return json.dumps(value, ensure_ascii=False)


def write_yaml_list(path, values):
    lines = "".join(f"- {quote(value)}\n" for value in values) or "[]\n"
    path.write_text("# Written by update_videos.py. Edit videos.txt instead.\n" + lines, encoding="utf-8")


def main():
    featured, categories = read_list((ROOT / "videos.txt").read_text(encoding="utf-8"))
    has_key = bool(os.environ.get("YOUTUBE_API_KEY"))
    if not has_key and any(kind == "playlist" for _, links in categories for kind, _, _ in links):
        sys.exit("videos.txt has a playlist, which needs YOUTUBE_API_KEY. See README.md. Nothing was changed.")
    if any(kind == "playlist" for kind, _, _ in featured):
        sys.exit("Featured takes video links, not playlists. Nothing was changed.")

    # Which category each video belongs to. A video's own link beats a playlist.
    wanted, vertical = {}, set()
    for wanted_kind in ("video", "playlist"):
        for category, links in categories:
            for kind, link, is_short in links:
                if kind != wanted_kind:
                    continue
                for video in [link] if kind == "video" else playlist_ids(link):
                    wanted.setdefault(video, category)
                    if is_short or wanted[video].lower() == "shorts":
                        vertical.add(video)
    if not wanted:
        sys.exit("videos.txt lists no videos. Nothing was changed.")

    folder = ROOT / "_videos"
    existing = {}
    for path in sorted(folder.glob("*.md")):
        match = re.search(r'^youtube:\s*["\']?([\w-]{11})', path.read_text(encoding="utf-8"), re.M)
        if match:
            existing[match[1]] = path

    new = [video for video in wanted if video not in existing]
    details = (details_from_api if has_key else details_from_page)(new)

    for video in new:
        if video not in details:
            warn(f"Skipped https://www.youtube.com/watch?v={video} (private, deleted, not finished, or details unavailable).")
            continue
        info = details[video]
        path = folder / f"{slugify(info['title']) or video}.md"
        if path.exists():
            path = folder / f"{path.stem}-{video.lower().strip('-_')}.md"
        lines = [
            "---",
            f"title: {quote(info['title'])}",
            f"youtube: {quote(video)}",
            f"category: {quote(wanted[video])}",
            f"date: {info['date']}",
            f"length: {quote(clock(info['seconds']))}",
        ]
        description = short_description(info["description"])
        if description:
            lines.append(f"description: {quote(description)}")
        if video in vertical:
            lines.append("vertical: true")
        path.write_text("\n".join(lines + ["---", ""]), encoding="utf-8")
        existing[video] = path
        print(f"Added {info['title']}")

    for video, path in list(existing.items()):
        if video not in wanted:
            path.unlink()
            del existing[video]
            print(f"Removed {path.name}")
            continue
        before = path.read_text(encoding="utf-8")
        line = f"category: {quote(wanted[video])}"
        after = re.sub(r"^category:.*$", lambda _: line, before, count=1, flags=re.M)
        if after != before:
            path.write_text(after, encoding="utf-8")

    slides = []
    for _, video, _ in featured:
        if video in existing:
            slides.append(video)
        else:
            warn(f"Featured video {video} also needs to be listed under a category.")
    write_yaml_list(ROOT / "_data" / "featured.yml", slides)
    write_yaml_list(ROOT / "_data" / "categories.yml", [name for name, _ in categories])
    print(f"{len(existing)} videos on the site, {len(slides)} featured.")


if __name__ == "__main__":
    main()
