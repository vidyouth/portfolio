#!/usr/bin/env python3
"""
Imports the project write-ups (.docx, one per project) into typed JSON that the
site and any frontend read. Re-run whenever a document changes:

    python3 scripts/import-project-docs.py "/path/to/portfolio folder"

Writes src/content/projects/<slug>.json. Architecture graphs live separately in
src/content/architecture/<slug>.json and are never overwritten by this script.
Needs: pip install python-docx
"""
import json, re, sys
from pathlib import Path
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph

OUT = Path(__file__).resolve().parent.parent / 'src' / 'content' / 'projects'

# File number -> slug and lenses. Lenses decide ordering per role on the site.
PROJECTS = {
    '01': ('referrai', ['ai-engineering', 'fullstack']),
    '02': ('logpulse', ['ai-engineering', 'ml-research']),
    '03': ('floorplan-rlvr', ['ml-research', 'ai-engineering']),
    '04': ('vuln-triage', ['ml-research', 'ai-engineering']),
    '05': ('rectifyclip', ['ml-research']),
    '06': ('ai-ops-copilot', ['ai-engineering', 'fullstack']),
    '07': ('hackforge', ['ai-engineering', 'fullstack']),
    '08': ('intentbridge', ['ai-engineering', 'fullstack', 'ml-research']),
    '09': ('querypilot', ['ai-engineering', 'fullstack']),
    '10': ('quill', ['ai-engineering', 'fullstack']),
    '11': ('cardioai', ['ml-research']),
    '12': ('estateiq', ['fullstack']),
    '13': ('robust-anomaly-detector', ['ml-research']),
}
# The projects shown on the site, in this order, with their display titles.
# Anything not listed here is imported as a draft: kept in the data, never published.
SHOWN = [
    ('referrai', 'ReferrAI – Referral and Commission Platform'),
    ('rectifyclip', 'RectifyCLIP – Perspective Robustness Optimization'),
    ('logpulse', 'LogPulse – Predictive Incident Intelligence'),
    ('vuln-triage', 'Explainable Vulnerability Triage'),
    ('intentbridge', 'IntentBridge – Intent-Aware Prompt Routing'),
    ('floorplan-rlvr', 'Verifier-Grounded RLVR for Floor-Plan Generation'),
    ('quill', 'Quill – Document Intelligence RAG App'),
    ('hackforge', 'HackForge – AI Engineering Workspace'),
]
SHOWN_ORDER = {slug: i + 1 for i, (slug, _) in enumerate(SHOWN)}
SHOWN_TITLE = dict(SHOWN)
FEATURED = set(SHOWN_ORDER)


def iter_blocks(document):
    for child in document.element.body.iterchildren():
        tag = child.tag.rsplit('}', 1)[-1]
        if tag == 'p':
            yield Paragraph(child, document)
        elif tag == 'tbl':
            yield Table(child, document)


def clean(s: str) -> str:
    return re.sub(r'\s+', ' ', s.replace(' ', ' ')).strip()


def table_rows(t: Table):
    rows = [[clean(c.text) for c in r.cells] for r in t.rows]
    # Merged cells repeat; drop exact consecutive duplicates within a row.
    out = []
    for r in rows:
        dedup = [c for i, c in enumerate(r) if i == 0 or c != r[i - 1]]
        out.append(dedup)
    return out


def repo_urls(text: str):
    return ['https://' + m.rstrip('.,)') for m in re.findall(r'github\.com/[\w.-]+/[\w.-]+', text)]


def section_key(heading: str) -> str:
    h = re.sub(r'^\d+\.\s*', '', heading).lower()
    for key, words in [
        ('overview', ['overview']), ('problem', ['problem']), ('contributions', ['my role']),
        ('stack', ['tech stack']), ('architecture', ['architecture']), ('features', ['key features']),
        ('challenges', ['challenges']), ('decisions', ['design decisions']), ('results', ['results']),
        ('limitations', ['limitations']), ('resumeBullets', ['resume']), ('keywords', ['skills and keywords']),
    ]:
        if any(w in h for w in words):
            return key
    return re.sub(r'\W+', '-', h).strip('-')


def parse(path: Path, number: str, overview_rows: dict):
    slug, lenses = PROJECTS[number]
    d = docx.Document(str(path))
    title, tagline, meta, tech = '', '', {}, []
    sections, current = {}, None

    for b in iter_blocks(d):
        if isinstance(b, Table):
            rows = table_rows(b)
            if current is None:
                meta = {r[0]: r[-1] for r in rows if len(r) >= 2}
            else:
                sections[current].append({'type': 'table', 'columns': rows[0], 'rows': rows[1:]})
            continue
        text, style = clean(b.text), b.style.name
        if not text:
            continue
        if style == 'Title' or (style == 'Heading 1' and not title):
            title = text
        elif style == 'Heading 1':
            current = section_key(text)
            sections[current] = []
        elif current is None:
            if text.lower().startswith('tech at a glance'):
                tech = [clean(t) for t in re.split(r'[,;]', text.split(':', 1)[1]) if clean(t)]
            elif not tagline:
                tagline = text
        elif style == 'Heading 2':
            sections[current].append({'type': 'h2', 'text': text})
        elif style.startswith('List'):
            sections[current].append({'type': 'li', 'text': text})
        else:
            sections[current].append({'type': 'p', 'text': text})

    def paras(key):
        return [b['text'] for b in sections.get(key, []) if b['type'] in ('p', 'li')]

    def items(key):
        return [b['text'] for b in sections.get(key, []) if b['type'] == 'li']

    def tables(key):
        return [b for b in sections.get(key, []) if b['type'] == 'table']

    def challenges():
        out, cur = [], None
        for b in sections.get('challenges', []):
            if b['type'] == 'h2':
                cur = {'title': b['text'], 'problem': '', 'fix': '', 'lesson': ''}
                out.append(cur)
            elif cur is not None:
                m = re.match(r'(Problem|Fix|Lesson|Solution|Result):\s*(.*)', b['text'])
                if m:
                    k = {'Solution': 'fix', 'Result': 'lesson'}.get(m.group(1), m.group(1).lower())
                    cur[k] = (cur[k] + ' ' + m.group(2)).strip()
                else:
                    cur['problem'] = (cur['problem'] + ' ' + b['text']).strip()
        return out

    stack = [
        {'area': r[0], 'technology': r[1] if len(r) > 2 else '', 'why': r[-1]}
        for t in tables('stack') for r in t['rows'] if len(r) >= 2
    ]
    decisions = [{'decision': r[0], 'reasoning': r[-1]} for t in tables('decisions') for r in t['rows'] if len(r) >= 2]
    results_tables = [{'columns': t['columns'], 'rows': t['rows']} for t in tables('results')]
    arch = sections.get('architecture', [])
    keywords_text = ' '.join(paras('keywords'))
    ov = overview_rows.get(number, {})
    repos = repo_urls(meta.get('Repository', '') + ' ' + meta.get('Repositories', ''))

    return slug, {
        'slug': slug,
        'order': SHOWN_ORDER.get(slug, 100 + int(number)),
        'title': SHOWN_TITLE.get(slug, title),
        'documentTitle': title,
        'tagline': tagline,
        'category': ov.get('type', meta.get('Type', '')),
        'when': ov.get('when', meta.get('Timeline', '')),
        'headline': ov.get('headline', ''),
        'lenses': lenses,
        'featured': slug in FEATURED,
        'draft': slug not in SHOWN_ORDER,
        'meta': {
            'type': meta.get('Type', ''),
            'timeline': meta.get('Timeline', ''),
            'team': meta.get('Team', ''),
            'role': meta.get('My role', ''),
            'status': meta.get('Status', ''),
        },
        'links': {'repositories': repos},
        'tech': tech,
        'overview': paras('overview'),
        'problem': paras('problem'),
        'contributions': {
            'intro': [b['text'] for b in sections.get('contributions', []) if b['type'] == 'p'],
            'items': items('contributions'),
        },
        'stack': stack,
        'architectureText': {
            'intro': [b['text'] for b in arch if b['type'] == 'p' and not b['text'].startswith('Architecture overview')],
            'steps': [b['text'] for b in arch if b['type'] == 'li'],
        },
        'features': items('features') or paras('features'),
        'challenges': challenges(),
        'decisions': decisions,
        'results': {
            'tables': results_tables,
            'notes': [b['text'] for b in sections.get('results', []) if b['type'] in ('p', 'li') and not b['text'].startswith('Measured')],
        },
        'limitations': items('limitations') or paras('limitations'),
        'resumeBullets': items('resumeBullets'),
        'keywords': [clean(k) for k in re.split(r'[,;·]', keywords_text) if clean(k)],
    }


def overview_table(folder: Path):
    f = next(folder.glob('00 *.docx'), None)
    if not f:
        return {}
    d = docx.Document(str(f))
    out = {}
    for t in d.tables:
        rows = table_rows(t)
        if rows and rows[0][:2] == ['#', 'Project']:
            for r in rows[1:]:
                if len(r) >= 5:
                    out[f'{int(r[0]):02d}'] = {'type': r[2], 'when': r[3], 'headline': r[4]}
    return out


def main():
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
    OUT.mkdir(parents=True, exist_ok=True)
    ov = overview_table(folder)
    for path in sorted(folder.glob('[0-9][0-9] *.docx')):
        number = path.name[:2]
        if number not in PROJECTS:
            continue
        slug, data = parse(path, number, ov)
        (OUT / f'{slug}.json').write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
        print(f'{slug}: {len(data["challenges"])} challenges, {len(data["stack"])} stack rows, {len(data["resumeBullets"])} bullets')


if __name__ == '__main__':
    main()
