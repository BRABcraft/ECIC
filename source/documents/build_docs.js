// Writes the Conference Overview and Press Release as Word documents.
//   npm install docx   then   node source/documents/build_docs.js
// Then run source/documents/export_pdf.ps1 to embed fonts and export the PDFs with Word.
const fs = require('fs'), path = require('path');
const D = require('docx');
const ROOT = path.resolve(__dirname, '../..');
const E = JSON.parse(fs.readFileSync(path.join(ROOT, 'source/data/event.json'), 'utf8'));
const SCHEDULE = JSON.parse(fs.readFileSync(path.join(ROOT, 'source/data/schedule.json'), 'utf8'));
const INK = '000000', SLATE = '555B68', BLUE = '1746FF', LINE = 'C9CDD6';   // neon yellow is for dark grounds only
const TEXT = 'Inter', HEAD = 'Inter SemiBold';
const W = 12240, H = 15840, M = 1296, BODY = W - 2 * M;        // 0.9 in margins

const run = (t, o = {}) => new D.TextRun({ text: t, ...o });
const rich = (s) => s.split(/(\*\*.+?\*\*)/).filter(Boolean).map((t) => t.startsWith('**') ? run(t.slice(2, -2), { font: HEAD }) : run(t));
const p = (s, o = {}) => new D.Paragraph({ children: rich(s), ...o });
const h1 = (s, brk = true) => new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, pageBreakBefore: brk, children: [run(s)] });
const h2 = (s) => new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [run(s)] });
const lead = (s) => p(s, { style: 'Lead' });
const li = (s) => p(s, { numbering: { reference: 'dash', level: 0 }, spacing: { after: 70 } });
const link = (t, url) => new D.ExternalHyperlink({ link: url, children: [run(t, { color: INK, underline: { type: 'single', color: INK } })] });
const gap = (n) => new D.Paragraph({ spacing: { before: 0, after: 0, line: n, lineRule: 'exact' }, children: [] });

const none = { style: D.BorderStyle.NONE, size: 0, color: 'auto' };
const rule = (c, size = 4) => ({ style: D.BorderStyle.SINGLE, size, color: c });
function table(widths, rows, { header = false, tight = false, boldFirst = true } = {}) {
  const pad = tight ? 52 : 84;
  return new D.Table({
    width: { size: BODY, type: D.WidthType.DXA }, columnWidths: widths, layout: D.TableLayoutType.FIXED,
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: rows.map((r, i) => new D.TableRow({
      cantSplit: true, tableHeader: header && i === 0,
      children: r.map((c, j) => new D.TableCell({
        width: { size: widths[j], type: D.WidthType.DXA },
        margins: { top: pad, bottom: pad, left: 0, right: 160 },
        borders: { top: header && i === 0 ? none : rule(i === (header ? 1 : 0) ? INK : LINE), bottom: i === rows.length - 1 ? rule(LINE) : none, left: none, right: none },
        children: [new D.Paragraph({ spacing: { after: 0, line: 264 }, children: header && i === 0 ? [run(c, { color: SLATE, size: 19 })]
          : boldFirst && j === 0 ? [run(c, { font: HEAD, size: 20 })] : rich(c).map((x) => x) , style: 'Cell' })],
      })),
    })),
  });
}
const image = (file, w, h, alt, extra = {}) => new D.ImageRun({ type: 'png', data: fs.readFileSync(path.join(__dirname, 'img', file)), transformation: { width: w, height: h }, altText: { name: alt, title: alt, description: alt }, ...extra });

const styles = {
  default: {
    document: { run: { font: TEXT, size: 21, color: INK }, paragraph: { spacing: { after: 130, line: 288 } } },
    heading1: { run: { font: HEAD, size: 58, color: INK, bold: false, characterSpacing: -26 }, paragraph: { spacing: { before: 0, after: 200, line: 240 }, keepNext: true } },
    heading2: { run: { font: HEAD, size: 26, color: INK, bold: false, characterSpacing: -6 }, paragraph: { spacing: { before: 260, after: 80, line: 260 }, keepNext: true } },
    title: { run: { font: HEAD, size: 60, color: 'FFFFFF', bold: false, characterSpacing: -26 }, paragraph: { spacing: { before: 0, after: 80, line: 228 }, keepNext: true } },
  },
  paragraphStyles: [
    { id: 'Lead', name: 'Lead', basedOn: 'Normal', next: 'Normal', run: { size: 27, color: INK, characterSpacing: -6 }, paragraph: { spacing: { after: 180, line: 312 } } },
    { id: 'Cell', name: 'Cell', basedOn: 'Normal', run: { size: 20 }, paragraph: { spacing: { after: 0, line: 264 } } },
    { id: 'Tag', name: 'Tag', basedOn: 'Normal', run: { font: HEAD, size: 19, color: BLUE }, paragraph: { spacing: { before: 0, after: 60 } } },
  ],
};
const numbering = { config: [{ reference: 'dash', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '–', alignment: D.AlignmentType.LEFT, style: { run: { font: TEXT, color: BLUE }, paragraph: { indent: { left: 300, hanging: 300 } } } }] }] };
const footer = (label) => new D.Footer({ children: [new D.Paragraph({
  border: { top: { ...rule(LINE), space: 10 } }, tabStops: [{ type: D.TabStopType.RIGHT, position: BODY }], spacing: { after: 0 },
  children: [run(label, { size: 17, color: SLATE }), new D.TextRun({ children: ['\t', D.PageNumber.CURRENT], size: 17, color: SLATE })] })] });
const page = { size: { width: W, height: H }, margin: { top: 1150, bottom: 1080, left: M, right: M, header: 600, footer: 560 } };

const clock = (t) => { const [h, m] = t.split(':'); return `${(+h + 11) % 12 + 1}:${m}`; };

/* ---------- Conference overview ---------- */
const overview = [
  new D.Paragraph({ spacing: { before: 0, after: 0, line: 240 }, children: [image('cover-banner.png', 816, 312, 'ECIC’27 logo over a map of the East Coast', {
    floating: { horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true, wrap: { type: D.TextWrappingType.NONE } } })] }),
  gap(600),
  new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [run('Conference'), new D.TextRun({ text: 'Overview', break: 1 })] }),
  new D.Paragraph({ spacing: { before: 60, after: 0 }, children: [run(`${E.date}`, { color: 'FFFFFF' }), new D.TextRun({ text: `${E.campus}, Virginia Beach`, color: 'FFFFFF', break: 1 })] }),
  gap(960),
  h1('Mission and vision', false),
  lead('The East Coast Innovation Conference (ECIC) is a one-day, multidisciplinary conference that connects real-world experience and innovative thinking with the next generation. ECIC’27 is its first edition.'),
  h2('Why ECIC exists'),
  p('What accomplished people know best is often what they never wrote down: how they chose a problem, when they nearly quit, which advice turned out to be wrong. That knowledge usually passes in private, between people who already know each other. ECIC puts it on a stage, in front of people who are still deciding what to work on.'),
  h2('Mission'),
  p('To give people with real experience a place to share it, challenge conventional thinking and encourage the people who will build next.'),
  h2('Long-term vision'),
  p('To become an annual East Coast conference where people starting their work meet people who have already done theirs.'),
  h2('What makes it different'),
  table([1700, 3300, BODY - 5000], [
    ['', 'Common practice', 'ECIC'],
    ['Speakers', 'Chosen for title or profile', 'Chosen for what they have done'],
    ['Subject', 'One industry or discipline', 'Many fields on one program'],
    ['Audience', 'Peers in one profession', 'Professionals and the next generation together'],
    ['Content', 'Finished results', 'Results, and the decisions behind them'],
  ], { header: true, tight: true }),

  h1('Objectives and audience'),
  lead('The first edition has one job: to prove that a room of people from different fields and generations has a great deal to say to each other.'),
  h2('Goals for 2027'),
  li('**Present a strong first program.** Speakers from different fields, each talking about work or experience of their own.'),
  li('**Put generations in the same room.** Students and early-career attendees alongside founders, researchers and working professionals.'),
  li('**Make time for conversation.** Breaks and exhibition time long enough to follow a talk with a real question.'),
  li('**Set the standard for the next edition.** Record what worked and what did not, and use it to plan the following year.'),
  h2('Who should attend, and what they should gain'),
  table([2900, BODY - 2900], [
    ['Students', 'A first-hand view of how people in many fields got started, and the chance to ask them about it.'],
    ['Early-career professionals', 'Candid accounts of decisions they are about to face themselves.'],
    ['Founders and makers', 'An informed audience for their work, and contact with people outside their own industry.'],
    ['Researchers and educators', 'A place to present work in progress to people from other disciplines.'],
    ['Members of the public', 'A day of specific, well-told stories about how things get made and discovered.'],
  ]),
  h2('What speakers and participants contribute'),
  p('**Speakers** bring a real story, told in enough detail to be useful, including what went wrong. They will be encouraged to stay for part of the day so that attendees can continue the conversation.'),
  p('**Poster presenters** bring research, designs or projects in any field, finished or in progress, and explain them in person.'),
  p('**Vendors** bring something to demonstrate and people who can answer questions about it.'),
  p('**Attendees** bring the questions. The format depends on them.'),

  h1('Format and schedule'),
  p(`**Confirmed:** ${E.date}, ${E.hours}, at ${E.campus}, with talks, poster exhibitions and vendor showcases.`),
  p('**Proposed:** one main stage, so that everyone hears the same talks, and a floor for posters and vendors that opens in every break. Keynotes run 30 to 40 minutes and short talks 15 to 20 minutes, both including questions. In the open conversation, speakers return together and the audience sets the topics.'),
  h2('Provisional schedule'),
  p('Times, order and titles may change as speakers are confirmed.', { style: 'Tag' }),
  table([2300, BODY - 2300], SCHEDULE.map((s) => [`${clock(s.start)} – ${clock(s.end)}`, `**${s.title}**${s.text ? '  ' + s.text : ''}`]), { tight: true, boldFirst: false }),
  h2('Networking and audience engagement'),
  p('More than three of the day’s eight and a half hours are set aside for check-in, breaks, posters, vendors and networking. Presenters stand with their work, and speakers are encouraged to stay on the floor after their sessions.'),

  h1('Venue and event experience'),
  lead(`ECIC’27 takes place on the campus of ${E.campus}, ${E.street}, ${E.city}.`),
  new D.Paragraph({ spacing: { before: 60, after: 60 }, children: [image('venue-map.png', 643, 338, 'Map of Hampton Roads showing the approximate position of the venue in Virginia Beach, east of Norfolk')] }),
  p('Venue position is approximate. Shoreline from Natural Earth.', { run: { size: 17 }, style: 'Cell' }),
  h2('Getting there'),
  p('From Interstate 64, take Exit 282 for Northampton Boulevard, then turn onto Wesleyan Drive. The campus is about two-thirds of a mile along, on the right. Norfolk International Airport (ORF) is about 10 minutes from campus. The university was called Virginia Wesleyan University until July 2026, so older maps may show that name.'),
  h2('To be announced'),
  p('Building and rooms, parking, accessibility arrangements, food and drink, and nearby hotels.'),
  h2('What the space needs'),
  li('A main room with a stage, projection and amplified sound, and seating for the full audience.'),
  li('An open floor close to the main room for poster boards and vendor tables, with access to power.'),
  li('Step-free access throughout, and a quiet room for speakers to prepare.'),
  h2('Atmosphere'),
  p('The aim is an event that is serious about its content and relaxed about everything else: one clear stage, readable slides, and breaks long enough to finish a conversation.'),

  h1('Speakers, partners and the future'),
  p('No speakers, sponsors or partners have been announced. Names will be published only after they are confirmed.', { style: 'Tag' }),
  h2('How speakers are chosen'),
  p('**First-hand:** they did it, built it, studied it or lived through it. **Specific:** the talk has a real story, with decisions and consequences the audience can follow. **Candid:** what went wrong is part of the talk, and sales pitches are not. **Varied:** the program as a whole covers different fields, backgrounds and stages of life.'),
  h2('Opportunities for sponsors and institutions'),
  p('The areas below are proposed. Terms are agreed directly with each organization.'),
  table([2900, BODY - 2900], [
    ['Program', 'Support a session or keynote. Speaker selection stays with ECIC.'],
    ['Student participation', 'Help students attend, travel or print and present their work.'],
    ['Poster exhibition', 'Fund poster boards, printing and recognition for presenters.'],
    ['Vendor showcase', 'Demonstrate a product or service at a table on the floor.'],
    ['Venue and services', 'Contribute space, equipment, food or technical support.'],
  ], { tight: true }),
  h2('After 2027'),
  p('The intention is to hold ECIC every year. As it grows, the aims are a longer program, more partner institutions, a larger poster exhibition and a public archive of talks. These are aims, not commitments, and future dates will be announced when they are set.'),
  h2('Take part'),
  table([2900, BODY - 2900], [
    ['Attend', 'Register on Eventbrite: shorturl.at/lzN9B. There is no admission charge.'],
    ['Speak or present', 'Email the name, a one-paragraph summary and what the audience will take from it.'],
    ['Exhibit or partner', 'Email your organization’s name and what you have in mind.'],
  ], { tight: true }),
  new D.Paragraph({ spacing: { before: 220, after: 0 }, children: [run(`${E.organizer}, Organizer   `, { font: HEAD }), link(E.email, 'mailto:' + E.email), run(`   ${E.phone}`)] }),
];

/* ---------- Press release ---------- */
const release = [
  new D.Paragraph({ spacing: { after: 420 }, children: [new D.ImageRun({ type: 'png', data: fs.readFileSync(path.join(ROOT, 'brand/logo/png/ecic27-primary-on-white.png')), transformation: { width: 187, height: 40 }, altText: { name: 'ECIC’27', title: 'ECIC’27', description: 'ECIC’27 logo' } })] }),
  new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: BODY }], spacing: { after: 160 }, children: [run('Press release', { font: HEAD }), run('  For immediate release', { color: SLATE }), run('\t' + E.release_date, { color: SLATE })] }),
  new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [run('East Coast Innovation Conference to hold inaugural event May\u00a022, 2027, in Virginia Beach', { size: 44 })] }),
  p('One-day conference will connect people with real-world experience to the next generation through talks, poster exhibitions and vendor showcases', { style: 'Lead' }),
  p(`**VIRGINIA BEACH, Va., Dec. 24, 2026** — The East Coast Innovation Conference (ECIC) today announced its inaugural event, ECIC’27, to be held Saturday, May 22, 2027, from 8:00 AM to 4:30 PM on the campus of ${E.campus}, ${E.street}, Virginia Beach.`),
  p('ECIC’27 is a multidisciplinary conference for people who have built, discovered or lived through something and are willing to explain how. The program will consist of talks, poster exhibitions and vendor showcases, with time between sessions for the audience to question speakers and presenters directly.'),
  p('The conference is intended for students, early-career professionals, founders, researchers and members of the public. Its purpose is to put first-hand experience, including the decisions and setbacks that published accounts leave out, in front of people who are choosing what to work on next.'),
  h2('Call for participation'),
  p('ECIC is accepting proposals for talks and posters, along with requests for vendor tables. Speakers will be selected for the experience they can share and how clearly they can explain it. Proposals can be sent to the contact below.'),
  p('Speakers, sponsors and the final schedule have not yet been announced. ECIC will publish them on its website as they are confirmed.'),
  h2('Registration'),
  new D.Paragraph({ children: [run('Registration is open to the public through Eventbrite at '), link('shorturl.at/lzN9B', E.register_url), run('. There is no admission charge.')] }),
  h2('About the East Coast Innovation Conference'),
  p('The East Coast Innovation Conference (ECIC) connects real-world experience and innovative thinking with the next generation. Its first edition, ECIC’27, takes place May 22, 2027, in Virginia Beach, Virginia. ECIC intends to hold the conference annually.'),
  new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: 200, after: 120 }, children: [run('###')] }),
  new D.Paragraph({ spacing: { after: 0 }, children: [run('Media contact  ', { font: HEAD }), run(`${E.organizer}, Organizer, ECIC   `), link(E.email, 'mailto:' + E.email), run(`   ${E.phone}`)] }),
];

const make = (title, children, label, file) => D.Packer.toBuffer(new D.Document({
  title, creator: 'East Coast Innovation Conference', description: title, styles, numbering,
  sections: [{ properties: { page }, footers: { default: footer(label) }, children }],
})).then((b) => fs.writeFileSync(path.join(ROOT, 'documents', file), b));

Promise.all([
  make('ECIC’27 — Conference Overview', overview, 'ECIC’27 Conference Overview', 'ECIC27-Conference-Overview.docx'),
  make('East Coast Innovation Conference to hold inaugural event May 22, 2027, in Virginia Beach', release, 'Issued by the East Coast Innovation Conference', 'ECIC27-Press-Release-2026-12-24.docx'),
]).then(() => console.log('Wrote 2 documents'));
