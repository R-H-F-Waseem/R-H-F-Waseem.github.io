#!/usr/bin/env python3
"""Build feed.json for the site: delayed quotes and news headlines.

Runs in GitHub Actions (see .github/workflows/feed.yml). Standard library only.
Sources are listed in feed/sources.json. A source that fails keeps its items from the
previous snapshot, so one bad feed never empties the page.
"""
import argparse
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

USER_AGENT = "Mozilla/5.0 (compatible; site-feed-builder/1.0)"
TIMEOUT = 15
MAX_BYTES = 12_000_000
MAX_AGE = timedelta(days=7)
MAX_NEWS = 48
TITLE_LIMIT = 170


def fetch(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "application/rss+xml, application/atom+xml, application/xml, application/json, */*",
    })
    with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
        data = res.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("response too large")
    return data


def local(tag):
    return tag.rsplit("}", 1)[-1].lower()


def child_text(node, *names):
    for child in node:
        if local(child.tag) in names and child.text and child.text.strip():
            return child.text.strip()
    return ""


def parse_time(text):
    if not text:
        return None
    text = text.strip()
    try:
        dt = parsedate_to_datetime(text)
    except (TypeError, ValueError):
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def clean_title(text):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > TITLE_LIMIT:
        text = text[:TITLE_LIMIT - 1].rsplit(" ", 1)[0] + "…"
    return text


def entry_link(node):
    links = [c for c in node if local(c.tag) == "link"]
    for c in links:  # Atom: <link rel="alternate" href="..."/>
        href = c.attrib.get("href")
        if href and c.attrib.get("rel", "alternate") == "alternate":
            return href.strip()
    for c in links:  # RSS: <link>...</link>
        if c.text and c.text.strip():
            return c.text.strip()
    return ""


def parse_feed(data, source, limit, now, skip=None):
    root = ET.fromstring(data)
    items = []
    for node in root.iter():
        if local(node.tag) not in ("item", "entry"):
            continue
        title = clean_title(child_text(node, "title"))
        link = entry_link(node)
        when = parse_time(child_text(node, "pubdate", "published", "updated", "date"))
        if not title or not when or not re.match(r"^https?://", link):
            continue
        if skip and re.search(skip, title, re.I):
            continue
        if when > now + timedelta(hours=1) or now - when > MAX_AGE:
            continue
        items.append({"source": source, "title": title, "link": link,
                      "time": when.strftime("%Y-%m-%dT%H:%M:%SZ")})
    items.sort(key=lambda x: x["time"], reverse=True)
    return items[:limit]


def build_news(config, previous, now):
    news, status = [], {}
    old = {}
    for item in previous.get("news", []):
        old.setdefault(item.get("source"), []).append(item)
    for feed in config.get("news", []):
        name, limit = feed["name"], int(feed.get("max", 6))
        key = name if name not in status else "%s (%d)" % (name, len(status) + 1)
        try:
            items = parse_feed(fetch(feed["url"]), name, limit, now, feed.get("skip"))
            status[key] = "ok %d" % len(items)
        except Exception as exc:  # keep the last good items for this source
            cutoff = (now - MAX_AGE).strftime("%Y-%m-%dT%H:%M:%SZ")
            items = [i for i in old.get(name, []) if i.get("time", "") >= cutoff][:limit]
            status[key] = "error: %s (kept %d)" % (str(exc)[:80], len(items))
        news.extend(items)
    seen, unique = set(), []
    for item in sorted(news, key=lambda x: x["time"], reverse=True):
        key = item["title"].lower()
        if key in seen or item["link"] in seen:
            continue
        seen.update((key, item["link"]))
        unique.append(item)
    return unique[:MAX_NEWS], status


def yahoo_quote(entry):
    symbol = entry["symbol"]
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/%s?range=1d&interval=1d"
           % urllib.parse.quote(symbol, safe=""))
    meta = json.loads(fetch(url))["chart"]["result"][0]["meta"]
    price = float(meta["regularMarketPrice"])
    prev = float(meta.get("chartPreviousClose") or meta.get("previousClose"))
    stamp = datetime.fromtimestamp(int(meta["regularMarketTime"]), timezone.utc)
    return {
        "symbol": symbol if re.fullmatch(r"[A-Z.]{1,6}", symbol) else entry.get("label", symbol),
        "label": entry.get("label", symbol),
        "kind": entry.get("kind", "price"),
        "price": round(price, 4),
        "prev": round(prev, 4),
        "change": round(price - prev, 4),
        "pct": round((price / prev - 1) * 100, 2) if prev else 0,
        "time": stamp.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "link": "https://finance.yahoo.com/quote/%s" % urllib.parse.quote(symbol, safe=""),
    }


def build_quotes(config, previous):
    old = {q.get("label"): q for q in previous.get("quotes", {}).get("items", [])}
    items, ok, errors = [], 0, []
    for entry in config.get("quotes", []):
        try:
            items.append(yahoo_quote(entry))
            ok += 1
        except Exception as exc:
            errors.append("%s: %s" % (entry["symbol"], str(exc)[:60]))
            kept = old.get(entry.get("label", entry["symbol"]))
            if kept:
                items.append(kept)
        time.sleep(0.4)
    status = "ok %d/%d" % (ok, len(config.get("quotes", [])))
    if errors:
        status += " · " + "; ".join(errors[:4])
    return {"source": "Yahoo Finance", "items": items}, status


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="feed/sources.json")
    ap.add_argument("--previous")
    ap.add_argument("--out", default="feed.json")
    args = ap.parse_args()

    with open(args.config, encoding="utf-8") as fh:
        config = json.load(fh)
    previous = {}
    if args.previous:
        try:
            with open(args.previous, encoding="utf-8") as fh:
                previous = json.load(fh)
        except (OSError, ValueError):
            previous = {}

    now = datetime.now(timezone.utc)
    news, news_status = build_news(config, previous, now)
    quotes, quote_status = build_quotes(config, previous)
    feed = {
        "generated": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "quotes": quotes,
        "news": news,
        "status": {"quotes": quote_status, "news": news_status},
    }
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(feed, fh, ensure_ascii=False, separators=(",", ":"))
    print("quotes:", quote_status)
    for name, state in news_status.items():
        print("news  :", name, "-", state)
    print("total headlines:", len(news))
    if not news and not quotes["items"]:
        sys.exit("nothing fetched")


if __name__ == "__main__":
    main()
