"""Builds the ECIC'27 website. Standard library only.

    py source/build.py

Reads   source/data/*.json, source/layout.html, source/pages/**/*.html
Writes  the finished pages to the project root, plus sitemap.xml, robots.txt, ecic27.ics
        and brand/ECIC27-Logo-Pack.zip
"""
import html
import json
import re
import zipfile
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
load = lambda n: json.loads((SRC / 'data' / n).read_text('utf8'))
EVENT, SCHEDULE, SPEAKERS, NEWS = (load(n + '.json') for n in ('event', 'schedule', 'speakers', 'announcements'))
NAV = [('about', 'About'), ('speakers', 'Speakers'), ('schedule', 'Schedule'),
       ('venue', 'Venue'), ('participate', 'Participate'), ('press', 'Press')]
esc = lambda s: html.escape(s, quote=True)


def minutes(t):
    h, m = t.split(':')
    return int(h) * 60 + int(m)


def clock(t):
    h, m = t.split(':')
    return f'{(int(h) - 1) % 12 + 1}:{m}'


def agenda():
    rows = ''
    for s in SCHEDULE:
        text = f'<p>{esc(s["text"])}</p>' if s['text'] else ''
        half = 'AM' if minutes(s['start']) < 720 else 'PM'
        rows += (f'<li class="slot slot--{s["kind"]}"><p class="slot__time"><time datetime="{s["start"].zfill(5)}">{clock(s["start"])}</time>'
                 f'<span> – {clock(s["end"])} {"PM" if minutes(s["end"]) >= 720 else half}</span></p>'
                 f'<div><h3>{esc(s["title"])}</h3>{text}</div></li>\n')
    return f'<ol class="agenda">\n{rows}</ol>'


def daybar():
    """The day drawn to scale: each block's width is its length in minutes."""
    out = ''
    for s in SCHEDULE:
        n = minutes(s['end']) - minutes(s['start'])
        out += (f'<li class="bar bar--{s["kind"]}" style="flex-grow:{n}"><span class="bar__time">{clock(s["start"])}</span>'
                f'<span class="bar__title">{esc(s["title"])}</span></li>\n')
    return f'<ol class="daybar">\n{out}</ol>'


def speakers(root):
    """Profiles for confirmed speakers. Empty until source/data/speakers.json has entries."""
    if not SPEAKERS:
        return ('<div class="pending"><p class="pending__lead">Speakers will be announced here.</p>'
                '<p>No ECIC’27 speakers have been announced yet. A name appears on this page only after that person has confirmed.</p></div>')
    out = ''
    for s in SPEAKERS:
        img = f'<img src="{root}assets/img/speakers/{esc(s["photo"])}" alt="Portrait of {esc(s["name"])}" loading="lazy">' if s.get('photo') else ''
        out += (f'<li class="speaker">{img}<h3>{esc(s["name"])}</h3><p class="speaker__role">{esc(s["role"])}</p>'
                f'<p>{esc(s["bio"])}</p></li>\n')
    return f'<ul class="speakers">\n{out}</ul>'


def news(root):
    out = ''
    for n in NEWS:
        href = EVENT['register_url'] if n['href'] == 'REGISTER' else root + n['href']
        text = f'<p>{esc(n["text"])}</p>' if n['text'] else ''
        out += (f'<li class="news__item"><p class="news__meta"><span>{esc(n["label"])}</span><span>{esc(n["date"])}</span></p>'
                f'<div><h3><a href="{esc(href)}">{esc(n["title"])}</a></h3>{text}</div></li>\n')
    return f'<ul class="news">\n{out}</ul>'


def render(path):
    raw = path.read_text('utf8')
    _, head, body = raw.split('---\n', 2)
    meta = dict(line.split(': ', 1) for line in head.strip().splitlines())
    rel = path.relative_to(SRC / 'pages').as_posix()
    root = '../' * rel.count('/')
    slug = rel.split('/')[0].removesuffix('.html')
    nav = ''.join(f'<li><a href="{root}{s}.html"{" aria-current=page" if s == slug else ""}>{t}</a></li>' for s, t in NAV)
    url = EVENT['site_url'] + '/' + ('' if rel == 'index.html' else rel)
    values = {**{k: esc(v) for k, v in EVENT.items()}, 'root': root, 'nav': nav, 'url': url,
              'title': esc(meta['title']), 'description': esc(meta['description']),
              'theme': meta.get('theme', 'plain'), 'agenda': agenda(), 'daybar': daybar(),
              'speakers': speakers(root), 'news': news(root),
              'robots': '<meta name="robots" content="noindex">' if rel == '404.html' else ''}
    page = (SRC / 'layout.html').read_text('utf8').replace('{{content}}', body.strip())
    page = re.sub(r'\{\{(\w+)\}\}', lambda m: values[m[1]], page)      # KeyError = typo in a page
    out = ROOT / rel
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, 'utf8', newline='\n')
    return rel


def extras(pages):
    base = EVENT['site_url']
    urls = ''.join(f'<url><loc>{base}/{"" if p == "index.html" else p}</loc></url>' for p in pages if p != '404.html')
    (ROOT / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', 'utf8')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {base}/sitemap.xml\n', 'utf8')
    ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ECIC//ECIC27//EN', 'BEGIN:VEVENT', 'UID:ecic27@ecic',
           'DTSTAMP:20261224T170000Z', 'DTSTART:20270522T120000Z', 'DTEND:20270522T203000Z',
           "SUMMARY:ECIC'27 – East Coast Innovation Conference",
           'LOCATION:Batten University\\, 5817 Wesleyan Drive\\, Virginia Beach\\, VA 23455', 'URL:' + EVENT['register_url'],
           'END:VEVENT', 'END:VCALENDAR', '']
    (ROOT / 'ecic27.ics').write_bytes('\r\n'.join(ics).encode('utf8'))


def logo_pack():
    logos = ROOT / 'brand' / 'logo'
    with zipfile.ZipFile(ROOT / 'brand' / 'ECIC27-Logo-Pack.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(logos.rglob('*.*')):
            z.write(f, Path('ECIC27-Logo-Pack') / f.relative_to(logos))


if __name__ == '__main__':
    built = [render(p) for p in sorted((SRC / 'pages').rglob('*.html'))]
    extras(built)
    logo_pack()
    print('Built', len(built), 'pages:', ', '.join(built))
