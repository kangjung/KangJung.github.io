"""Build static, bilingual landing pages from assets/appList.json.

Run from the repository root: python scripts/generate-landings.py
Manual product pages stay independent. Also renders emoticon sets from the homepage editor.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path
from urllib.parse import urlparse, parse_qs



ROOT = Path(__file__).resolve().parents[1]
BASE = "https://kangjung.github.io"
ITEMS = [
    item for item in json.loads((ROOT / "assets/appList.json").read_text(encoding="utf-8"))
    if item.get("landingMode") != "manual"
]


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def localized(value: object, lang: str) -> str:
    if isinstance(value, dict):
        return str(value.get(lang) or value.get("ko") or value.get("en") or "")
    return str(value or "")


def asset(value: object, lang: str) -> str:
    path = localized(value, lang)
    if not path:
        return ""
    if path.startswith("./"):
        return "/game" + path[1:]
    return path


def screenshots(item: dict, lang: str) -> list[str]:
    manual = item.get("screenshots")
    if manual:
        shots = manual.get(lang) or manual.get("ko") if isinstance(manual, dict) else manual
        return [asset(path, lang) for path in shots]
    folder = ROOT / "game" / "img" / "shots" / item["slug"]
    if not folder.is_dir():
        return []
    return [
        "/game/img/shots/" + item["slug"] + "/" + path.name
        for path in sorted(folder.iterdir())
        if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}
    ]


def prose(raw: str) -> tuple[list[str], list[str]]:
    paragraphs, bullets = [], []
    for block in re.split(r"\n\s*\n", raw.strip()):
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        plain = []
        for line in lines:
            if line.startswith(("- ", "* ")):
                bullets.append(line[2:].strip())
            elif line.lower() not in {"주요 기능", "주요 기능:", "key features", "key features:"}:
                plain.append(line)
        if plain:
            paragraphs.append(" ".join(plain))
    return paragraphs, bullets


"""Shared markup for static product pages. Art and order follow the homepage."""

HOME = (ROOT / "_layouts/kangjung-home.html").read_text(encoding="utf-8")
EDITOR = (ROOT / "_includes/works.html").read_text(encoding="utf-8")
WORKS = {w["slug"]: w for w in json.loads(EDITOR.split('<script id="works-data" type="application/json">', 1)[1].split("</script>", 1)[0])}
INTROS = json.loads((ROOT / "scripts/landing_copy.json").read_text(encoding="utf-8"))
LANGUAGES = {"ko": "한국어", "en": "English", "ja": "日本語"}
GROUPS = {"app": "apps", "game": "games", "sticker": "emoticons"}
TYPE_NAMES = {"app": ("앱", "App", "アプリ"), "game": ("게임", "Game"), "sticker": ("이모티콘", "Emoticon")}
BOOKS = [
    ("책장", "Bookshelf"), ("독서 기록", "Reading log"), ("마음에 남은 문장", "Favorite passages"),
    ("독서 통계", "Reading statistics"), ("월간 독서 엽서", "Monthly reading postcard"), ("책등으로 보기", "Book spines")
]
STICKER_SHOTS = {
    "wawang": [
        (6, "혀를 날름", "Tongue flick"), (11, "졸린 눈으로 커피 한 잔", "A sleepy sip of coffee"),
        (8, "로딩 중", "Still loading"), (10, "엄지 척", "Thumbs up"), (21, "축하해!", "Congratulations!"),
    ],
    "kiwi": [
        (3, "일이 산더미", "Buried in work"), (5, "눈물이 뚝뚝", "In tears"), (7, "좋아해요", "A little crush"),
        (14, "힘내요", "Cheering you on"), (2, "양손 가득 쇼핑", "Shopping spree"),
    ],
    "office-notes": [
        (1, "왜 커피 마셔도 졸리냐", "Why am I still sleepy after coffee?"),
        (6, "점심 뭐 먹지?", "What’s for lunch?"),
        (15, "이게 내 일이 맞나?", "Is this even my job?"),
        (17, "나만 이상한건가?", "Is it just me?"),
        (4, "집에 가고파", "I want to go home"),
    ],
}
JA = {"Creations": "作品一覧", "Emoticons": "絵文字", "Blog": "ブログ", "Naver Blog": "Naver ブログ",
      "Dev notes": "開発ノート", "About": "自己紹介", "OGQ Market": "OGQ マーケット"}


def loc(lang, ko, en, ja=None):
    return {"ko": ko, "en": en, "ja": ja or en}[lang]


def chrome(lang, languages):
    """Use the same logo, links, icons and email dialog as the homepage."""
    home = "/en/" if lang == "en" else "/"
    start = HOME.index('<svg class="symbols"')
    header = HOME[start:HOME.index("<main>", start)]
    footer = HOME[HOME.index("<footer>"):HOME.index('<dialog id="about"')]
    contact = HOME[HOME.index('<dialog id="contact"'):].split("</dialog>", 1)[0] + "</dialog>"
    if lang != "ja" and len(languages) > 1:
        contact = HOME[HOME.index('<dialog id="about"'):HOME.index('<dialog id="contact"')] + contact
    controls = "".join(
        f'<a class="language" href="{esc(path)}" lang="{code}" hreflang="{code}" aria-label="{LANGUAGES[code]}">{code.upper()}</a>'
        for code, path in languages.items() if code != lang
    )
    header = re.sub(r'<button id="lang".*?</button>', controls, header)
    if lang == "ja" or len(languages) == 1:
        header = header.replace('<button data-open="about"', '<a href="{{ lang_path }}/tabs/about"').replace('>소개</button>', '>소개</a>')
    header = header.replace('href="#work"', f'href="{home}#work"').replace('href="#emoticons"', f'href="{home}#emoticons"')
    header = header.replace('aria-label="메뉴"', f'aria-label="{loc(lang,"메뉴","Menu","メニュー")}"')
    header = header.replace('aria-label="어두운 화면으로 전환"', f'aria-label="{loc(lang,"어두운 화면으로 전환","Switch to dark mode","ダークモード")}"')
    def translate(part):
        part = part.replace("{{ lang_path }}", home.rstrip("/")).replace('href="#top"', f'href="{home}"')
        part = part.replace('aria-label="닫기"', f'aria-label="{loc(lang,"닫기","Close","閉じる")}"')
        def label(match):
            en, ko = match.groups()
            jp = JA.get(en, {"Email": "メール", "Copy address": "アドレスをコピー", "Write email": "メールを書く"}.get(en, en))
            return ">" + loc(lang, ko, en, jp) + "<"
        return re.sub(r' data-en="([^"]+)">([^<]*)<', label, part)
    return translate(header), translate(footer), translate(contact)


def artwork(slug, work, image):
    art = work.get("art", "cover")
    folder = "/assets/home/work/"
    def pic(src):
        return f'<img alt="" src="{esc(src)}" fetchpriority="high">'
    if work.get("preview"):
        images = "".join(pic(f"/assets/home/{slug}/{n}.png") for n in work["preview"])
    elif art == "phones":
        images = "".join('<span class="phone">' + pic(folder + slug + suffix) + '</span>' for suffix in ("-01.webp", "-02.webp"))
    elif slug == "pickip":
        images = '<span class="app-mark">' + pic(folder+"pickip.svg") + '</span>' + pic(folder+"pickip.webp")
    elif slug in ("spin-harvest", "city-heist") or not work:
        art = "badge" if slug == "spin-harvest" else "cover"
        images = pic(image) if image else ""
    else:
        images = pic(folder + slug + ".webp")
    return f'<div class="art {art}" data-item="{slug}" aria-hidden="true">{images}</div>'


def gallery(slug, kind, lang, title, shots):
    if not shots:
        return ""
    labels = {"sticker": ("이모티콘 미리보기", "Emoticons"), "app": ("앱 화면", "App screens", "アプリ画面"), "game": ("게임 화면", "Game screens")}
    caption = loc(lang, *labels[kind])
    swatches = ""
    if kind == "sticker":
        colors = [("light", "밝은 배경", "Light background"), ("blue", "하늘색 배경", "Blue background"), ("dark", "어두운 배경", "Dark background")]
        swatches = '<div class="swatches" role="group" aria-label="' + loc(lang, "미리보기 배경색", "Preview background") + '">'
        for color, ko, en in colors:
            text = loc(lang, ko, en)
            swatches += f'<button data-value="{color}" aria-pressed="{str(color=="light").lower()}" aria-label="{text}" title="{text}"></button>'
        swatches += "</div>"
    images = []
    for i, shot in enumerate(shots):
        if isinstance(shot, tuple):
            path, label = shot
        else:
            path = shot
            label = f"{title} · {caption} {i+1}"
            if slug == "secret-shelf" and i < len(BOOKS):
                label = loc(lang, *BOOKS[i])
        note = f'<span class="note">{esc(label)}</span>' if slug == "pickip" else ""
        images.append(f'<a href="{esc(path)}" class="shot" aria-label="{esc(label)} · {loc(lang,"크게 보기","Enlarge","拡大表示")}">'
                      f'<img src="{esc(path)}" alt="{esc(label)}" loading="lazy" decoding="async">{note}</a>')
    count = len(images)
    layout = "sticker" if kind == "sticker" else slug
    cols = count if count <= 6 else (count+1)//2
    return f'''<section class="wrap gallery" id="screenshots">
    <div class="block-heading"><h2>{caption}</h2>{swatches}</div>
    <div class="tiles shots-{layout}" style="--cols:{cols}" data-count="{count}">{"".join(images)}</div>
  </section>'''


def document(slug, kind, lang, title, head, languages, stores, shots, extras="", policy="", image=""):
    home = "/en/" if lang == "en" else "/"
    work = WORKS.get(slug, {})
    tone = work.get("bg", "#dce8f6")
    dark = " deep" if tone.lower() in {"#08061c", "#202e29", "#24262f", "#232133", "#6e6e6e", "#203443"} else ""
    header, footer, contact = chrome(lang, languages)
    links = []
    for name, url in stores:
        if name == "Play":
            name = loc(lang, "바로 플레이", "Play now")
        if name == "원스토어":
            name = loc(lang, name, "ONE store")
        style = "solid" if not links else "extra"
        links.append(f'<a class="{style}" href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(name)}</a>')
    if not links:
        links.append('<span class="release">' + loc(lang, "개발 중", "In development") + (" · Windows PC" if slug == "city-heist" else "") + '</span>')
    if kind != "sticker":
        legal = f'<a href="{esc(policy)}">{loc(lang,"개인정보 처리방침","Privacy policy","プライバシーポリシー")}</a>' if policy else ""
        if slug == "spin-harvest":
            legal += '<a href="/game/SpinHarvest/OFL.txt">글꼴 라이선스</a>'
        mail = "mailto:aaggf1112@gmail.com" + ("?subject=Animal%20Escape" if slug == "animal-escape" else "")
        legal += f'<a href="{mail}">{loc(lang,"문의하기","Contact","お問い合わせ")}</a>'
        footer = footer.replace("<footer>", f'<footer><div class="wrap" id="policies">{legal}</div>')
    heading = loc(lang, "만든 것들", "Creations", "作品一覧")
    location = GROUPS[kind]
    type_label = loc(lang, *TYPE_NAMES[kind])
    intro = esc(loc(lang,*INTROS.get(slug, work.get("desc", ("",""))))).replace("\n", "<br>")
    gallery_html = gallery(slug, kind, lang, title, shots)
    media = artwork(slug, work, image)
    version = "?v=stickers2" if kind == "sticker" else ""
    click = loc(lang,"본문으로 이동","Skip to content","本文へ移動")
    return f'''<!doctype html>
<html lang="{lang}">
<head>
{head.strip()}
  <link rel="preload" href="/assets/home/font.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/home/home.css{version}">
  <link rel="stylesheet" href="/assets/home/work.css{version}">
  <script>
    try {{
      document.documentElement.dataset.theme = localStorage.getItem('color-scheme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    }} catch {{}}
  </script>
  <script src="/assets/home/showcase.js{version}" defer></script>
  <script src="/assets/home/work.js" defer></script>
</head>
<body data-work="{slug}">
<a class="skip" href="#main">{click}</a>
{header}<main id="main">
  <div class="spotlight{dark}" data-slug="{slug}" style="--tone:{esc(tone)}">
    <div class="wrap composition">
      <div class="copy">
        <div class="crumb">
          <a href="{home}#work"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg>{heading}</a>
          <span class="sep">/</span><a href="{home}#{location}">{type_label}</a>
        </div>
        <h1 id="title">{esc(title)}</h1>
        <p>{intro}</p>
        <div class="places" id="download">{"".join(links)}</div>
      </div>
      {media}
    </div>
  </div>
  {gallery_html}
  {extras}
  <section class="wrap related">
    <div class="block-heading"><h2>{loc(lang,"다른 작품","More creations","ほかの作品")}</h2><a href="{home}#work">{loc(lang,"전체 보기","View all","すべて見る")}</a></div>
    <div class="grid"></div>
  </section>
</main>
{footer}
{contact}
<dialog id="viewer" aria-labelledby="view-caption">
  <form method="dialog"><button aria-label="{loc(lang,"닫기","Close","閉じる")}"><svg class="icon"><use href="#x"/></svg></button></form>
  <div id="picture"></div>
  <div class="view-tools"><button id="prev">{loc(lang,"이전","Previous","前へ")}</button><strong id="view-caption" aria-live="polite"></strong><button id="next">{loc(lang,"다음","Next","次へ")}</button></div>
</dialog>
</body>
</html>
'''


def sticker(work, lang):
    slug = work["slug"]
    title = loc(lang, *work["title"])
    root = f"/emoticons/{slug}/"
    paths = {"ko": root, "en": root + "en/"}
    url = BASE + paths[lang]
    desc = loc(lang, *work["desc"])
    cover = work["preview"][len(work["preview"]) // 2]
    schema = {"@context":"https://schema.org", "@type":"CreativeWork", "name": title, "url":url,
              "image": BASE + f"/assets/home/{slug}/{cover}.png", "author":{"@type":"Person","name":"KangJung"}, "sameAs":work["url"]}
    head = f'''  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(title)} | KangJung</title>
  <meta name="description" content="{esc(desc)}">
  <link rel="canonical" href="{url}">
  <link rel="alternate" hreflang="ko" href="{BASE}{paths["ko"]}">
  <link rel="alternate" hreflang="en" href="{BASE}{paths["en"]}">
  <link rel="alternate" hreflang="x-default" href="{BASE}{root}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{schema["image"]}">
  <script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>'''
    shots = [(f"/assets/home/{slug}/{n}.png", loc(lang, ko, en)) for n, ko, en in STICKER_SHOTS[slug]]
    return document(slug, "sticker", lang, title, head, paths, [(loc(lang, "네이버 OGQ마켓에서 보기","View on OGQ Market"), work["url"])], shots)



def render(item: dict, lang: str) -> str:
    slug, kind = item["slug"], item["type"]
    group = "games" if kind == "game" else "apps"
    title = localized(item.get("title"), lang)
    desc = localized(item.get("desc"), lang)
    long_desc = localized(item.get("longDesc"), lang) or desc
    paragraphs, bullets = prose(long_desc)
    features = item.get("features")
    if isinstance(features, dict):
        bullets = features.get(lang) or features.get("ko") or bullets
    icon = asset(item.get("icon"), lang)
    cover = asset(item.get("img"), lang) or icon
    shots = screenshots(item, lang)
    page_path = f"/{group}/{slug}/" + ("en/" if lang == "en" else "")
    url = BASE + page_path
    ko_url = BASE + f"/{group}/{slug}/"
    en_url = ko_url + "en/"
    page_title = f"{title} | KangJung"
    lead = desc if desc else paragraphs[0]
    stores = item.get("stores") or []
    body = "".join(f"<p>{esc(p)}</p>" for p in paragraphs)
    video = item.get("video", "")
    video_id = urlparse(video).path.split("/")[-1] if video else ""
    # Some legacy embeds have an outdated path but the correct clip in playlist.
    playlist_id = parse_qs(urlparse(video).query).get("playlist", [""])[0] if video else ""
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", playlist_id) and playlist_id != video_id:
        video_id = playlist_id
    schema = {
        "@context": "https://schema.org",
        "@type": "MobileApplication" if kind == "app" else "VideoGame",
        "name": title, "description": lead, "url": url,
        "image": BASE + cover if cover.startswith("/") else cover, "inLanguage": lang,
        "author": {"@type": "Person", "name": "KangJung", "url": BASE + "/"},
    }
    if kind == "app":
        schema["operatingSystem"] = "Android"
    if stores:
        schema["sameAs"] = [s["url"] for s in stores]
    schema_json = json.dumps(schema, ensure_ascii=False).replace("</", "<\\/")
    head = f'''  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffffff">
  <title>{esc(page_title)}</title>
  <meta name="description" content="{esc(lead)}">
  <link rel="canonical" href="{esc(url)}">
  <link rel="alternate" hreflang="ko" href="{esc(ko_url)}">
  <link rel="alternate" hreflang="en" href="{esc(en_url)}">
  <link rel="alternate" hreflang="x-default" href="{esc(ko_url)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{esc(page_title)}">
  <meta property="og:description" content="{esc(lead)}">
  <meta property="og:url" content="{esc(url)}">
  <meta property="og:image" content="{esc(BASE + cover if cover.startswith('/') else cover)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{schema_json}</script>'''
    links = [(s["name"], s["url"]) for s in stores] if item.get("status") != "developing" else []
    if slug == "secret-shelf":
        links.insert(1, (loc(lang, "웹에서 열기", "Open on web"), "https://mysecretshelf.vercel.app/bookshelf"))
    extras = ""
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
        extras = (
            f'<section class="wrap film"><h2>{loc(lang,"플레이 영상","Gameplay video")}</h2>'
            f'<iframe src="https://www.youtube-nocookie.com/embed/{esc(video_id)}" '
            f'title="{esc(title)}" loading="lazy" allowfullscreen></iframe></section>'
        )
    if bullets:
        body += "<ul>" + "".join(f"<li>{esc(line)}</li>" for line in bullets) + "</ul>"
    if body and (long_desc != desc or bullets):
        heading = loc(lang, "앱 소개", "About the app") if kind == "app" else loc(lang, "게임 소개", "About the game")
        extras += f'<section class="wrap notes"><details><summary>{heading}</summary>{body}</details></section>'
    policy = "/privacy" if kind == "app" or any("play.google.com" in s["url"] for s in stores) else ""
    return document(slug, kind, lang, title, head, {"ko":f"/{group}/{slug}/", "en":f"/{group}/{slug}/en/"},
                    links, shots, extras, policy, cover)


def main() -> None:
    for item in ITEMS:
        if not re.fullmatch(r"[a-z0-9-]+", item["slug"]):
            raise ValueError(f"Invalid slug: {item['slug']}")
        group = "games" if item["type"] == "game" else "apps"
        for lang in ("ko", "en"):
            folder = ROOT / group / item["slug"]
            if lang == "en":
                folder = folder / "en"
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "index.html").write_text(render(item, lang), encoding="utf-8", newline="\n")
    stickers = [work for work in WORKS.values() if work["type"] == "sticker"]
    for work in stickers:
        slug = work["slug"]
        if slug not in STICKER_SHOTS:
            raise ValueError(f"Missing emoticon previews for {slug}")
        for lang in ("ko", "en"):
            folder = ROOT / "emoticons" / slug / ("en" if lang == "en" else "")
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "index.html").write_text(sticker(work, lang), encoding="utf-8", newline="\n")
    print(f"Generated {2*(len(ITEMS)+len(stickers))} pages. Manual works unchanged.")


if __name__ == "__main__":
    main()
