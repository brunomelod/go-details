"""Extract structured content blocks from the go-details.com backup.

Usage: python3 -I scripts/extract-site-content.py site-backup .
Writes <project>/src/content/site-pages.json and copies referenced images
to <project>/public/images/site/.
"""
import json, os, re, shutil, sys, urllib.parse
from html.parser import HTMLParser

BACKUP, PROJECT = sys.argv[1], sys.argv[2]
manifest = json.load(open(f"{BACKUP}/manifest.json"))
asset_files = {u: v["file"] for u, v in manifest["assets"].items() if "file" in v}
IMG_DIR = f"{PROJECT}/public/images/site"
os.makedirs(IMG_DIR, exist_ok=True)

PAGES = [
    "residential-cleaning", "home-cleaning", "airbnb-turnover-service",
    "move-in-move-out-cleaning", "commercial-cleaning", "auto-detailing",
    "shine-pristine", "express-detail", "prime-wash", "incredible-interior",
    "add-on-services", "about-us", "our-results", "careers", "faqs",
    # privacy-policy has its own hand-written page (src/app/privacy-policy).
    "gift-card", "terms-of-service",
    "thankyou-auto-detailing", "thankyou-property-cleaning", "thankyou-bundle",
]

VOID = {"img", "br", "hr", "meta", "link", "input", "source"}
SKIP = {"script", "style", "svg", "noscript"}


class Sections(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.sections, self.cur, self.skip = [], [], None, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class") or ""
        if tag in SKIP:
            self.skip += 1
        is_top = tag in ("section", "div", "footer") and re.search(
            r"(^| )(section|hero_section|footer)( |$)", cls)
        if is_top and self.cur is None:
            self.cur = {"cls": cls, "items": [], "depth": len(self.stack)}
            self.sections.append(self.cur)
        if self.cur is not None and not self.skip:
            if tag == "img":
                self.cur["items"].append(("img", cls, a.get("src") or "", a.get("alt") or "", False))
            if tag == "a" and a.get("href"):
                self.cur["items"].append(("href", cls, a["href"], "", False))
            if "pricing_block" in cls:
                self.cur["items"].append(("mark", "pricing_block", "", "", False))
        if tag not in VOID:
            self.stack.append((tag, cls))

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip:
            self.skip -= 1
        if tag in VOID:
            return
        while self.stack:
            t, _ = self.stack.pop()
            if self.cur is not None and len(self.stack) == self.cur["depth"]:
                self.cur = None
            if t == tag:
                break

    def handle_data(self, d):
        if self.skip or self.cur is None:
            return
        t = re.sub(r"\s+", " ", d).strip()
        if not t:
            return
        tag, cls = self.stack[-1] if self.stack else ("", "")
        # find nearest anchor in stack (text inside a link/button)
        # 5th field: True when the text is a button/link label (inside <a class="btn ...">)
        a_cls = next((c for (tg, c) in reversed(self.stack) if tg == "a"), None)
        in_btn = a_cls is not None and ("btn" in a_cls or "services_card" in a_cls or tag == "a")
        self.cur["items"].append(("text", cls, t, tag, in_btn))


copied = {}


def local_image(url):
    if not url:
        return None
    if url in copied:
        return copied[url]
    src = asset_files.get(url)
    if not src:
        return None
    name = urllib.parse.unquote(os.path.basename(url))
    name = re.sub(r"^[0-9a-f]{24}_", "", name)  # drop Webflow id prefix
    name = re.sub(r"[^A-Za-z0-9.\-]+", "-", name).strip("-").lower()
    base, ext = os.path.splitext(name)
    final, n = name, 2
    while os.path.exists(f"{IMG_DIR}/{final}") and copied.get(url) is None and \
            open(f"{IMG_DIR}/{final}", "rb").read() != open(f"{BACKUP}/{src}", "rb").read():
        final = f"{base}-{n}{ext}"
        n += 1
    shutil.copyfile(f"{BACKUP}/{src}", f"{IMG_DIR}/{final}")
    copied[url] = f"/images/site/{final}"
    return copied[url]


CURRENT = {"slug": ""}


def clean_href(h):
    h = h.replace("https://go-details.com", "") or "/"
    if h.startswith("/#") or h == "#All-Services":
        return "/#services"
    if h.startswith("#"):
        if CURRENT["slug"] == "gift-card":
            return "mailto:office@go-details.com?subject=Gift%20Card"
        if CURRENT["slug"] == "careers":
            return "mailto:office@go-details.com?subject=Job%20Application"
        return "/residential-cleaning" if "Home" in h else "/quiz-intro"
    return h


def ctas_from(items):
    """Pair button hrefs with their label text."""
    out, seen = [], set()
    for i, it in enumerate(items):
        if it[0] == "href" and "btn" in it[1]:
            label = next((x[2] for x in items[i + 1:i + 4] if x[0] == "text" and x[4]), None)
            if label and label.lower() not in seen:
                seen.add(label.lower())
                out.append({"label": label, "href": clean_href(it[2]),
                            "style": "primary" if not any(k in it[1] for k in ("secondary", "tertiary")) else "secondary"})
    return out


def texts(items):
    return [it for it in items if it[0] == "text" and not it[4]]


def block_for(sec):
    cls, items = sec["cls"], sec["items"]
    t = texts(items)
    tags = [x[1] for x in t]
    alltext = " ".join(x[2] for x in t)
    imgs = [x for x in items if x[0] == "img"]
    tag_label = next((x[2] for x in t if "section_tag" in x[1]), None)

    if cls.startswith("footer") or "Book Once. We Handle Everything." in alltext and len(t) < 8:
        return None
    if any("counter" in c for c in tags):
        return {"type": "stats"}
    if any("rating_count" in c for c in tags):
        return {"type": "reviews"}
    if "Proudly Serving" in alltext:
        h2 = next(x[2] for x in t if x[3] == "h2" and "Proudly" in x[2])
        return {"type": "serviceArea", "title": h2}

    if cls.startswith("hero_section"):
        h1 = next((x[2] for x in t if x[3] == "h1"), None)
        sub = [x[2] for x in t if x[3] in ("p", "div") and "mobile" not in x[1] and "text-block" not in x[1]]
        bg = next((x[2] for x in imgs if "hero_bg" in x[1]), None)
        after = items[[i for i, x in enumerate(items) if x[0] == "text" and x[3] == "h1"][0]:] if h1 else items
        return {"type": "hero", "title": h1, "text": sub[-1] if sub else None,
                "image": local_image(bg), "ctas": ctas_from(after)}

    if any("cta_image" in x[1] for x in imgs):
        img = next(x[2] for x in imgs if "cta_image" in x[1])
        h2 = next((x[2] for x in t if x[3] == "h2"), "")
        desc = next((x[2] for x in t if x[3] in ("div", "p") and x[2] != h2), None)
        return {"type": "cta", "title": h2, "text": desc, "image": local_image(img), "ctas": ctas_from(items)}

    if "no-radius" in cls and sum(1 for x in t if x[3] == "h2") == 1 and len(t) <= 3:
        q = next(x[2] for x in t if x[3] == "h2")
        who = next((x[2] for x in t if x[3] != "h2"), None)
        return {"type": "testimonial", "quote": q.strip("\"“”"), "author": who}

    if any("accordion_answer" in c and "light" in c for c in tags) or cls == "section" and alltext.startswith("FAQs"):
        h2 = next((x[2] for x in t if x[3] == "h2"), "FAQs")
        intro = next((x[2] for x in t if x[3] == "p" and "accordion" not in x[1]), None)
        faqs, q = [], None
        for x in t:
            if x[3] == "h3":
                q = {"q": x[2], "a": ""}
                faqs.append(q)
            elif q and x[3] in ("p", "div", "span", "strong", "em", "li"):
                q["a"] = (q["a"] + " " + x[2]).strip()
        return {"type": "faq", "title": h2, "text": intro, "items": faqs, "ctas": ctas_from(items)}

    if any(x[1] == "price" for x in t):
        # auto detailing package tabs: tab names, then groups of vehicle cards
        h2 = next(x[2] for x in t if x[3] == "h2" and x[1] != "price")
        intro = next((x[2] for x in t if x[3] == "p"), None)
        names = []
        for it in items:
            if it[0] == "img" and "pricing_icon" in it[1]:
                break
            # tab labels are the plain divs between the intro and the first card
            if it[0] == "text" and it[3] == "div" and "section_tag" not in it[1]:
                names.append(it[2])
        cards, card = [], None
        for it in items:
            if it[0] == "img" and "pricing_icon" in it[1]:
                card = {"vehicle": None, "icon": local_image(it[2]), "price": None, "features": []}
                cards.append(card)
            elif it[0] == "text" and card is not None:
                if it[3] == "h3":
                    card["vehicle"] = it[2]
                elif it[1] == "price":
                    card["price"] = int(re.sub(r"\D", "", it[2]))
                elif it[3] == "div" and it[2] != "$" and "featured" not in it[1] and card["price"] is not None:
                    card["features"].append(it[2])
        per = len(cards) // max(1, len(names))
        tabs = [{"name": n, "cards": cards[i * per:(i + 1) * per]} for i, n in enumerate(names)]
        return {"type": "autoPricing", "tag": tag_label, "title": h2, "text": intro, "tabs": tabs}

    if any(x[0] == "mark" for x in items):
        h2 = next(x[2] for x in t if x[3] == "h2")
        intro = next((x[2] for x in t if x[3] == "p" and "maxwidth" in x[1]), None)
        plans, plan = [], None
        hrefs = iter([clean_href(x[2]) for x in items if x[0] == "href" and "btn" in x[1]])
        for idx, x in enumerate(t):
            if x[3] == "h3" and "h4-heading-style" in x[1]:
                if re.match(r"(Starting at|From|\$)", x[2]):
                    plan["price"] = x[2]
                else:
                    plan = {"title": x[2], "subtitle": None, "features": [], "price": None,
                            "featured": idx > 0 and "featured_tag" in t[idx - 1][1]}
                    plans.append(plan)
            elif plan is not None and x[3] == "p" and plan["subtitle"] is None and not plan["features"]:
                plan["subtitle"] = x[2]
            elif plan is not None and x[3] == "div" and "featured_tag" not in x[1]:
                plan["features"].append(x[2])
        labels = [x for x in ctas_from(items)]
        btns = [(clean_href(it[2]), next((y[2] for y in items[i + 1:i + 4] if y[0] == "text" and y[4]), ""))
                for i, it in enumerate(items) if it[0] == "href" and "btn" in it[1]]
        for p, b in zip(plans, btns):
            p["cta"] = {"href": b[0], "label": b[1]}
        return {"type": "pricing", "tag": tag_label, "title": h2, "text": intro, "plans": plans}

    if any("services_card" in it[1] for it in items if it[0] == "href"):
        h2 = next((x[2] for x in t if x[3] == "h2"), "")
        intro = next((x[2] for x in t if x[3] == "p"), None)
        cards, card = [], None
        for it in items:
            if it[0] == "href" and "services_card" in it[1]:
                card = {"href": clean_href(it[2]), "image": None, "title": None, "text": None}
                cards.append(card)
            elif card is not None and it[0] == "img":
                card["image"] = card["image"] or local_image(it[2])
            elif card is not None and it[0] == "text" and it[3] == "h3":
                card["title"] = it[2]
            elif card is not None and it[0] == "text" and it[3] == "div" and card["title"] and not card["text"] \
                    and it[2].lower() not in ("start now", "learn more"):
                card["text"] = it[2]
        return {"type": "serviceCards", "tag": tag_label, "title": h2, "text": intro, "cards": cards,
                "ctas": [c for c in ctas_from(items)]}

    # Legal / long-form pages
    if sum(1 for x in t if x[3] == "h2") >= 5 and sum(1 for x in t if x[3] == "p") >= 8:
        body = [{"tag": x[3] if x[3] in ("h1", "h2", "h3", "li") else "p", "text": x[2]}
                for x in t if x[3] in ("h1", "h2", "h3", "p", "li", "div")]
        return {"type": "prose", "content": body}

    # Generic feature block
    h2 = next((x[2] for x in t if x[3] == "h2"), None)
    intro, feats, cur = [], [], None
    item_imgs = []
    seen_title = False
    for it in items:
        if it[0] == "text" and it[4]:
            continue
        if it[0] == "text":
            if it[2] == h2 and not seen_title:
                seen_title = True
                continue
            if "section_tag" in it[1]:
                continue
            if it[3] in ("h3", "h4") and "gift_card-info-title" not in it[1]:
                cur = {"title": it[2], "subtitle": None, "text": "", "bullets": [], "image": None, "href": None}
                feats.append(cur)
            elif "gift_card-info-title" in it[1] and cur:
                cur["subtitle"] = it[2]
            elif cur is None:
                if it[3] in ("p", "div", "em", "span", "strong") and "tag" not in it[1]:
                    intro.append(it[2])
            elif "_tag" not in it[1]:
                if not cur["text"]:
                    cur["text"] = it[2]
                elif it[3] == "div":
                    cur["bullets"].append(it[2])
                else:
                    cur["text"] = cur["text"] + " " + it[2]
        elif it[0] == "img":
            img = local_image(it[2])
            if not img or img.endswith(".svg"):
                if cur is not None and img and not cur["image"]:
                    cur["image"] = img
                continue
            if cur is not None and not cur["image"] and "hover-accordion" not in it[1] and "tab-image" not in it[1]:
                cur["image"] = img
            else:
                item_imgs.append(img)
        elif it[0] == "href" and cur is not None and "btn" not in it[1] and not cur["href"]:
            cur["href"] = clean_href(it[2])
    if not h2 and not feats and not item_imgs:
        return None
    if h2 and h2[:1] in "\"“" and not feats:
        names = [x for x in intro]
        return {"type": "quotes", "quotes": [h2.strip("\"“”")], "authors": names, "images": item_imgs}
    return {"type": "features", "tag": tag_label, "title": h2, "paragraphs": intro,
            "items": feats, "images": list(dict.fromkeys(item_imgs)), "dark": " dark" in f" {cls}",
            "ctas": ctas_from(items)}


out = {}
for slug in PAGES:
    CURRENT["slug"] = slug
    p = Sections()
    html = open(f"{BACKUP}/pages/{slug}.html").read()
    p.feed(html[html.find("<body"):])
    info = manifest["pages"][f"https://go-details.com/{slug}"]
    blocks = [b for b in (block_for(s) for s in p.sections) if b]
    og = info["meta"].get("og:image")
    out[slug] = {
        "slug": slug,
        "title": info["title"],
        "description": info["meta"].get("description"),
        "ogImage": local_image(og) if og else None,
        "blocks": blocks,
    }
    print(slug, [b["type"] for b in blocks])

os.makedirs(f"{PROJECT}/src/content", exist_ok=True)
json.dump(out, open(f"{PROJECT}/src/content/site-pages.json", "w"), indent=1, ensure_ascii=False)
total = sum(os.path.getsize(f"{IMG_DIR}/{f}") for f in os.listdir(IMG_DIR))
print(f"images: {len(os.listdir(IMG_DIR))} files, {total / 1e6:.1f} MB")
