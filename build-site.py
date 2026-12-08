"""Build the tutorial website. Python standard library only.

Run:  python build-site.py

1. Syncs catalog.json with the *.html tutorials in tutorials/
   (adds new ones, drops ones whose file is gone).
2. Writes a fresh site/ folder: index.html, the other files in site-src/
   (the home page's CSS and JS) and copies of every tutorial.
   Entries with "hidden": true stay in catalog.json but are left out of site/.
Upload the site/ folder to your web host. Never edit site/ by hand.
"""
import json
import os
import re
import shutil
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
TUTORIALS = os.path.join(ROOT, "tutorials")
CATALOG = os.path.join(ROOT, "catalog.json")
TEMPLATE = os.path.join(ROOT, "site-src", "index.html")
OUT = os.path.join(ROOT, "site")
MARKER = ".generated-by-build-site"
LANGS = ("zh-Hans", "zh-Hant")  # each catalog entry may hold {"title", "description", "category"} per language
PLACEHOLDER = re.compile(r'(<script id="catalog" type="application/json">).*?(</script>)', re.S)


def fail(msg):
    print("ERROR: " + msg)
    sys.exit(1)


def html_title(path):
    with open(path, encoding="utf-8", errors="ignore") as f:
        m = re.search(r"<title[^>]*>(.*?)</title>", f.read(), re.I | re.S)
    title = re.sub(r"\s+", " ", m.group(1)).strip() if m else ""
    return title or os.path.splitext(os.path.basename(path))[0]


def load_catalog():
    if not os.path.exists(CATALOG):
        return []
    try:
        with open(CATALOG, encoding="utf-8-sig") as f:  # -sig: tolerate files saved by Notepad
            data = json.load(f)
    except ValueError as e:
        fail(f"catalog.json is not valid JSON: {e}")
    if not isinstance(data, list):
        fail("catalog.json must be a list of tutorials")
    return data


def main():
    if not os.path.isdir(TUTORIALS):
        fail("tutorials/ folder not found")
    tutorials = sorted(f for f in os.listdir(TUTORIALS)
                       if f.lower().endswith(".html") and os.path.isfile(os.path.join(TUTORIALS, f)))
    catalog = load_catalog()

    # 1. sync catalog.json
    changed = False
    kept = []
    for t in catalog:
        if t.get("file") in tutorials:
            kept.append(t)
        else:
            print(f"Removed: {t.get('file')} (file not found)")
            changed = True
    known = {t["file"] for t in kept}
    for f in tutorials:
        if f not in known:
            p = os.path.join(TUTORIALS, f)
            kept.append({
                "file": f,
                "title": html_title(p),
                "description": "",
                "category": "General",
                "added": time.strftime("%Y-%m-%d", time.localtime(os.path.getmtime(p))),
            })
            print(f"Added: {f}, set its description/category in catalog.json")
            changed = True
    if changed:
        with open(CATALOG, "w", encoding="utf-8", newline="\n") as f:
            json.dump(kept, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print("catalog.json updated.")
    else:
        print("catalog.json: no changes.")

    # 2. rebuild site/
    with open(TEMPLATE, encoding="utf-8") as f:
        template = f.read()
    if not PLACEHOLDER.search(template):
        fail('site-src/index.html is missing <script id="catalog" type="application/json">')
    if os.path.exists(OUT):
        old = os.listdir(OUT)
        if old and MARKER not in old:
            fail("site/ exists but was not made by this script. Move or rename it, then run again.")
        # empty the folder but keep it, so a preview server running inside site/ doesn't block the build
        for name in old:
            p = os.path.join(OUT, name)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    else:
        os.makedirs(OUT)
    open(os.path.join(OUT, MARKER), "w").close()

    # every other file in site-src/ (the home page's CSS and JS) is copied as is
    src_dir = os.path.dirname(TEMPLATE)
    for name in os.listdir(src_dir):
        p = os.path.join(src_dir, name)
        if name == os.path.basename(TEMPLATE):
            continue
        if os.path.isdir(p):
            shutil.copytree(p, os.path.join(OUT, name))
        else:
            shutil.copyfile(p, os.path.join(OUT, name))

    shown = [t for t in kept if not t.get("hidden")]
    for t in shown:
        shutil.copyfile(os.path.join(TUTORIALS, t["file"]), os.path.join(OUT, t["file"]))
    data = json.dumps(shown, ensure_ascii=False, indent=1).replace("</", "<\\/")
    page = PLACEHOLDER.sub(lambda m: m.group(1) + data + m.group(2), template, count=1)
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(page)

    # 3. summary
    print(f"Built site/ with {len(shown)} tutorials.")
    for t in kept:
        if t.get("hidden"):
            print(f"  Hidden: {t['file']}")
    empty = [t["file"] for t in shown if not str(t.get("description", "")).strip()]
    for f in empty:
        print(f"  No description yet: {f}")
    for t in shown:
        missing = [lang for lang in LANGS if not str((t.get(lang) or {}).get("title", "")).strip()]
        if missing:
            print(f"  No {' or '.join(missing)} title yet (shows English): {t['file']}")
    print("Upload the site/ folder to your web host.")


if __name__ == "__main__":
    main()
