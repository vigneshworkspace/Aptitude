// Unified reader for aptitude-notes-site.html — read topics as plain text.
//   node read.js              list all topics (with numbers)
//   node read.js 6            print topic #6 as readable text
//   node read.js compound     print the topic whose id contains "compound"
//   node read.js all          print every topic as text
const fs = require('fs');
const html = fs.readFileSync('aptitude-notes-site.html', 'utf8');

// split into topic sections at <h2 id="...">
const re = /<h2 id="([a-z0-9-]+)"/g;
let m, marks = [];
while ((m = re.exec(html))) marks.push({ id: m[1], pos: m.index });
const sections = marks.map((mk, i) => ({
  n: i + 1, id: mk.id,
  html: html.slice(mk.pos, (i + 1 < marks.length) ? marks[i + 1].pos : html.indexOf('<section class="endcta"'))
}));

function toText(h) {
  return h
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<span class="kx-d">\$\$([\s\S]*?)\$\$<\/span>/g, (x, t) => '\n    [ ' + t.trim() + ' ]\n')
    .replace(/<\/(h2|h3|h4|p|li|tr|div|section|blockquote|pre)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '  - ')
    .replace(/<th[^>]*>|<td[^>]*>/gi, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&rarr;/g, '→').replace(/&times;/g, '×').replace(/&#9998;/g, '✎').replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

const arg = (process.argv[2] || '').toLowerCase();
if (!arg) {
  console.log('Topics in aptitude-notes-site.html:\n');
  sections.forEach(s => console.log('  ' + String(s.n).padStart(2) + '. ' + s.id));
  console.log('\nUsage: node read.js <number|id|all>');
} else if (arg === 'all') {
  sections.forEach(s => console.log('\n================ ' + s.n + '. ' + s.id + ' ================\n\n' + toText(s.html)));
} else {
  const s = sections.find(x => String(x.n) === arg || x.id.includes(arg));
  if (!s) { console.error('No topic matches "' + arg + '". Run with no args to list.'); process.exit(1); }
  console.log(toText(s.html));
}
