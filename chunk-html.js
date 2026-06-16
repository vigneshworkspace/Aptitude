// Split aptitude-notes-site.html into per-topic parts for cheap reading.
// The real .html is left untouched; parts + index go to chunks_site/.
const fs = require('fs');
const html = fs.readFileSync('aptitude-notes-site.html', 'utf8');
const dir = 'chunks_site';
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(dir)) fs.rmSync(dir + '/' + f);

const re = /<h2 id="([a-z0-9-]+)"/g;
let m, marks = [];
while ((m = re.exec(html))) marks.push({ id: m[1], pos: m.index });

const parts = [];
parts.push({ name: '00_head.html', a: 0, b: marks.length ? marks[0].pos : html.length });
for (let i = 0; i < marks.length; i++) {
  const a = marks[i].pos;
  const b = (i + 1 < marks.length) ? marks[i + 1].pos : html.length;
  parts.push({ name: String(i + 1).padStart(2, '0') + '_' + marks[i].id + '.html', a, b });
}

const lineOf = (idx) => html.slice(0, idx).split('\n').length;
const totalLines = html.split('\n').length;
let index = '# aptitude-notes-site.html  |  ' + parts.length + ' parts  |  ' + html.length + ' chars  |  ' + totalLines + ' lines\n';
index += '# Read this index, then ONE part. To EDIT, use the line range to Read/Edit the real file directly.\n\n';
for (const p of parts) {
  fs.writeFileSync(dir + '/' + p.name, html.slice(p.a, p.b), 'utf8');
  index += p.name.padEnd(28) + ' | lines ' + lineOf(p.a) + '-' + lineOf(p.b) + ' | ' + (p.b - p.a) + ' chars\n';
}
fs.writeFileSync(dir + '/index.txt', index, 'utf8');
console.log('wrote ' + parts.length + ' parts to ' + dir + '/');
