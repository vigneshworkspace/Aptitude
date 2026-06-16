// Build the interview-prep aptitude site from authored topic objects.
//   node build2.js <data.json>      where data.json = { count, topics:[ {id,title,intro,formulas,concepts,practice,tutorPrompt} ] }
// Deterministic: all HTML/escaping done here. Math via KaTeX. Interactive solve + copy-prompt.
const fs = require('fs');

const dataPath = process.argv[2];
if (!dataPath || !fs.existsSync(dataPath)) { console.error('usage: node build2.js <data.json>'); process.exit(1); }
let raw = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
let topics = raw.topics || raw.result?.topics || raw;
if (!Array.isArray(topics)) { console.error('no topics array in data'); process.exit(1); }

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const byId = {};
topics.forEach(t => { byId[t.id] = t; });

// sidebar groups = single source of truth for order
const GROUPS = [
  { name: 'Work & Motion', ids: ['time-work', 'speed-distance-time', 'boats-streams', 'clocks'] },
  { name: 'Interest & Commerce', ids: ['simple-interest', 'compound-interest', 'profit-loss'] },
  { name: 'Percent · Average · Ratio · Mixture', ids: ['percentages', 'averages', 'ratios', 'mixture-alligation'] },
  { name: 'Number Theory', ids: ['number-system', 'lcm-hcf'] },
  { name: 'Counting (focus)', ids: ['permutations', 'combinations'] },
  { name: 'More', ids: ['simplification', 'mensuration', 'ages'] },
];
const ORDER = GROUPS.flatMap(g => g.ids).filter(id => byId[id]);

// ---------- HTML builders ----------
function steps(arr) {
  return '<ol class="steps">' + (arr || []).map(s => `<li>${esc(s)}</li>`).join('') + '</ol>';
}
function workedExample(ex) {
  if (!ex) return '';
  return `<div class="wex"><div class="mini-lbl">Worked example</div>`
    + `<p class="sq">${esc(ex.q)}</p>${steps(ex.steps)}`
    + `<p class="ans"><strong>Answer:</strong> ${esc(ex.answer)}</p></div>`;
}
function solveWidget(item, kind) {
  const accept = (item.accept && item.accept.length ? item.accept : [item.answer]).concat([item.answer]);
  const acc = accept.map(a => esc(a)).join('|');
  return `<div class="solve" data-kind="${kind}">`
    + `<p class="sq">${esc(item.q)}</p>`
    + `<div class="solve-row"><input class="solve-in" type="text" autocomplete="off" placeholder="Type your answer" aria-label="your answer">`
    + `<button class="solve-check" type="button">Check</button>`
    + `<button class="solve-show" type="button">Show solution</button></div>`
    + `<div class="solve-verdict" aria-live="polite"></div>`
    + `<div class="solve-sol" hidden><div class="mini-lbl">Solution</div>${steps(item.steps)}`
    + `<p class="ans"><strong>Answer:</strong> ${esc(item.answer)}</p></div>`
    + `<span class="solve-accept" hidden>${acc}</span></div>`;
}
function topicSection(t) {
  const formulas = (t.formulas || []).length
    ? `<div class="formulas-box"><div class="mini-lbl">Quick formulas</div><ul class="kit-formulas">`
      + t.formulas.map(f => `<li>${esc(f)}</li>`).join('') + `</ul></div>` : '';
  const concepts = (t.concepts || []).map((c, i) =>
    `<div class="concept">`
    + `<h3 class="h3sec reveal" id="${t.id}-c${i + 1}">${esc(c.name)}</h3>`
    + `<p class="idea">${esc(c.idea)}</p>`
    + workedExample(c.example)
    + (c.tryit ? `<div class="tryit"><div class="mini-lbl tryit-lbl">Your turn</div>${solveWidget(c.tryit, 'try')}</div>` : '')
    + `</div>`).join('');
  const practice = (t.practice || []).length
    ? `<section class="practice"><h3 class="h3sec reveal" id="${t.id}-practice">Practice — solve these</h3>`
      + `<p class="practice-hint">Work top to bottom. Type an answer and Check; the full worked solution appears if you miss it.</p>`
      + t.practice.map(p => solveWidget(p, 'practice')).join('') + `</section>` : '';
  const prompt = (t.tutorPrompt || '').trim();
  const promptbar = prompt
    ? `<div class="promptbar"><button class="copy-prompt" type="button">Copy AI-tutor prompt</button>`
      + `<span class="copy-msg" aria-live="polite"></span>`
      + `<pre class="prompt-src" hidden>${esc(prompt)}</pre></div>` : '';
  return `<section class="topic">`
    + `<h2 id="${t.id}" class="topic-h2">${esc(t.title)}</h2>`
    + `<p class="intro">${esc(t.intro)}</p>`
    + promptbar + formulas + concepts + practice + `</section>`;
}

let toc = '';
for (const g of GROUPS) {
  const ids = g.ids.filter(id => byId[id]);
  if (!ids.length) continue;
  toc += `<div class="grp">${esc(g.name)}</div>\n`;
  for (const id of ids) toc += `<a href="#${id}">${esc(byId[id].title)}</a>\n`;
}
const mtoc = `<details class="mtoc" id="topics"><summary>Browse topics</summary><nav class="mtoc-list">${toc}</nav></details>`;
const article = ORDER.map(id => topicSection(byId[id])).join('\n');

const navMenuHtml = GROUPS.map(g => {
  const ids = g.ids.filter(id => byId[id]);
  if (!ids.length) return '';
  return `<div class="nm-col"><div class="nm-grp">${esc(g.name)}</div>`
    + ids.map(id => `<a href="#${id}">${esc(byId[id].title)}</a>`).join('') + `</div>`;
}).join('');
const navIds = ['time-work', 'percentages', 'permutations', 'compound-interest', 'profit-loss'];
const navLinks = navIds.filter(id => byId[id]).map(id => `<a href="#${id}">${esc(byId[id].title.replace(/ &.*$/, '').replace('Speed, Distance & Time', 'Speed'))}</a>`).join('');

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Aptitude for Interviews — solve, don't memorise</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"></script>
<style>
  :root{
    --ink:#1c1b2e; --ink-soft:#565472; --paper:#f2f1f9; --card:#fdfcff;
    --line:#dcd8ee; --brand:#5b4bdb; --brand-2:#473bc0; --brand-deep:#241a52;
    --accent:#ffcd5b; --accent-deep:#f4a93b; --ok:#1ba672; --no:#d9534f;
    --link:#473bc0; --shadow:rgba(36,26,82,.10); --r:18px;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html{scroll-behavior:smooth}
  body{background:var(--paper);color:var(--ink);font-family:'Inter',system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased;overflow-x:hidden}
  ::selection{background:var(--accent);color:var(--ink)}
  a{color:var(--link);text-decoration:none}
  a:hover{text-decoration:underline;text-underline-offset:3px}
  #progress{position:fixed;top:0;left:0;height:3px;width:0;background:var(--brand);z-index:200;transition:width .1s linear}

  .nav-wrap{position:sticky;top:0;z-index:100;padding:14px 22px}
  .nav-wrap::before{content:"";position:absolute;inset:0;background:linear-gradient(var(--paper),rgba(242,241,249,.5) 60%,transparent);pointer-events:none}
  .nav-inner{position:relative;max-width:1180px;margin:0 auto}
  .nav{position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;
    background:rgba(253,252,255,.72);-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%);
    border:1px solid rgba(91,75,219,.14);border-radius:18px;padding:10px 12px 10px 18px;
    box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 10px 30px -12px rgba(36,26,82,.3);transition:box-shadow .25s,border-color .25s}
  .nav-wrap.scrolled .nav{box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 16px 36px -10px rgba(36,26,82,.45);border-color:rgba(91,75,219,.24)}
  .brand{display:flex;align-items:center;gap:11px;font-family:'Fraunces';font-weight:600;font-size:1.28rem;letter-spacing:-.02em;color:var(--brand-deep);text-decoration:none}
  .brand:hover{text-decoration:none}
  .logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(140deg,#6d5cf0,var(--brand) 55%,#3f2fb0);color:#fff;font-family:'Fraunces';font-weight:700;font-size:1.05rem;display:flex;align-items:center;justify-content:center;flex:none;box-shadow:0 2px 8px rgba(91,75,219,.45),0 0 0 1px rgba(255,255,255,.25) inset;position:relative}
  .logo::after{content:"";position:absolute;left:5px;right:5px;top:4px;height:9px;border-radius:6px;background:linear-gradient(rgba(255,255,255,.55),transparent)}
  .links{display:flex;align-items:center;gap:4px;font-size:.92rem;font-weight:500}
  .links a{position:relative;color:var(--ink-soft);padding:8px 12px;border-radius:9px;transition:color .15s}
  .links a::after{content:"";position:absolute;left:12px;right:12px;bottom:5px;height:2px;border-radius:2px;background:var(--accent);transform:scaleX(0);transform-origin:left;transition:transform .2s}
  .links a:hover{color:var(--brand);text-decoration:none}
  .links a:hover::after{transform:scaleX(1)}
  .nav-right{display:flex;align-items:center;gap:10px}
  .cta{background:linear-gradient(135deg,#6d5cf0,var(--brand));color:#fff;font-weight:600;border:none;border-radius:999px;padding:11px 18px;font-size:.93rem;cursor:pointer;transition:transform .15s,box-shadow .15s;text-decoration:none;display:inline-flex;align-items:center;gap:8px;box-shadow:0 6px 16px -6px rgba(91,75,219,.6)}
  .cta:hover{transform:translateY(-1px);box-shadow:0 10px 22px -6px rgba(91,75,219,.7);text-decoration:none}
  .cta:focus-visible,.links a:focus-visible,.nm-col a:focus-visible{outline:2px solid var(--brand);outline-offset:3px}
  .browse-btn .chev{width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg) translateY(-1px);transition:transform .2s}
  .browse-btn[aria-expanded="true"] .chev{transform:rotate(-135deg) translateY(-1px)}
  .nav-menu{position:absolute;top:calc(100% + 10px);left:0;right:0;z-index:99;
    background:rgba(253,252,255,.9);-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);
    border:1px solid rgba(91,75,219,.16);border-radius:18px;padding:20px 22px;
    box-shadow:0 26px 64px -22px rgba(36,26,82,.55);animation:nm-in .18s ease}
  @keyframes nm-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
  .nav-menu[hidden]{display:none}
  .nm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 26px}
  .nm-col{min-width:0}
  .nm-grp{font-family:'JetBrains Mono';font-size:.62rem;letter-spacing:.14em;text-transform:uppercase;color:var(--brand-2);font-weight:700;margin:0 0 6px}
  .nm-col a{display:block;color:var(--ink);padding:7px 10px;border-radius:8px;font-size:.95rem;font-weight:500;transition:background .12s,color .12s}
  .nm-col a:hover{background:rgba(91,75,219,.09);color:var(--brand);text-decoration:none}
  @media(max-width:920px){.links{display:none}.nav-menu{max-height:70vh;overflow-y:auto}.nm-grid{grid-template-columns:1fr 1fr;gap:14px 18px}}
  @media(max-width:560px){.nm-grid{grid-template-columns:1fr}.cta{padding:10px 15px}}
  @media(prefers-reduced-motion:reduce){.nav-menu{animation:none}.links a::after,.browse-btn .chev{transition:none}}

  .hero{max-width:1180px;margin:0 auto;padding:44px 26px 22px}
  .tag{display:inline-block;font-family:'JetBrains Mono';font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:var(--brand);border:1px solid var(--brand);border-radius:999px;padding:7px 15px;background:rgba(91,75,219,.06)}
  h1.title{font-family:'Fraunces';font-weight:600;letter-spacing:-.025em;line-height:1.0;font-size:clamp(2.5rem,7vw,5rem);margin:22px 0 0;max-width:17ch}
  h1.title em{font-style:italic;color:var(--brand)}
  .sub{margin-top:20px;font-size:1.16rem;color:var(--ink-soft);max-width:60ch}
  .meta{display:flex;align-items:center;gap:14px;margin-top:24px;font-size:.9rem;color:var(--ink-soft);font-family:'JetBrains Mono';flex-wrap:wrap}
  .meta .dot{width:4px;height:4px;border-radius:50%;background:var(--ink-soft)}

  .wrap{max-width:1180px;margin:0 auto;padding:46px 26px 40px;display:grid;grid-template-columns:248px 1fr;gap:54px;align-items:start}
  .toc{position:sticky;top:96px;font-size:.9rem;max-height:calc(100vh - 120px);overflow-y:auto;padding-right:6px}
  .toc h4{font-family:'JetBrains Mono';font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:var(--brand-2);margin-bottom:10px}
  .toc .grp{font-family:'JetBrains Mono';font-size:.62rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);opacity:.7;margin:16px 0 6px}
  .toc a{display:block;color:var(--ink-soft);padding:5px 0;border-left:2px solid transparent;padding-left:12px;margin-left:-12px;line-height:1.35}
  .toc a:hover,.toc a.active{color:var(--brand);border-left-color:var(--brand);text-decoration:none}
  @media(max-width:920px){.wrap{grid-template-columns:1fr;gap:0}.toc{display:none}}

  article{min-width:0;max-width:820px}
  .topic-h2{font-family:'Fraunces';font-weight:600;font-size:clamp(2.1rem,5vw,3.1rem);letter-spacing:-.025em;line-height:1.04;margin:10px 0 14px;scroll-margin-top:92px;padding-top:34px;border-top:2px solid var(--brand)}
  .topic:first-child .topic-h2{border-top:none;padding-top:0}
  .intro{font-size:1.18rem;color:var(--ink);margin-bottom:16px}
  .h3sec{font-family:'Fraunces';font-weight:600;font-size:clamp(1.35rem,3vw,1.85rem);letter-spacing:-.02em;line-height:1.14;margin:30px 0 10px;scroll-margin-top:92px;color:var(--brand-deep)}
  .idea{font-size:1.12rem;line-height:1.7;margin-bottom:14px}

  .mini-lbl{font-family:'JetBrains Mono';font-size:.66rem;letter-spacing:.13em;text-transform:uppercase;color:var(--brand-2);font-weight:700;margin-bottom:8px}
  ol.steps{counter-reset:s;list-style:none;margin:6px 0 12px;padding:0}
  ol.steps>li{counter-increment:s;position:relative;padding-left:40px;font-size:1.05rem;margin-bottom:.55rem;line-height:1.55;min-height:25px}
  ol.steps>li::before{content:counter(s);position:absolute;left:0;top:.02em;width:25px;height:25px;border-radius:50%;background:var(--brand);color:#f0edff;font-family:'JetBrains Mono';font-size:.76rem;font-weight:700;display:flex;align-items:center;justify-content:center}
  .sq{font-family:'Fraunces';font-weight:600;font-size:1.12rem;line-height:1.35;margin-bottom:10px}
  .ans{background:rgba(255,205,91,.2);border:1px solid var(--accent-deep);border-radius:9px;padding:9px 13px;margin:8px 0 2px;font-size:1.05rem}
  .ans strong{color:var(--brand-deep)}

  .wex{background:#f7f6fe;border:1px solid var(--line);border-left:4px solid var(--brand);border-radius:12px;padding:16px 18px;margin:12px 0 16px}
  .formulas-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin:6px 0 22px;box-shadow:0 4px 16px var(--shadow)}
  .kit-formulas{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
  .kit-formulas li{font-size:1rem;background:#ece9f9;border:1px solid var(--line);border-radius:8px;padding:7px 12px}

  .tryit{margin:8px 0 6px}
  .tryit-lbl{color:var(--accent-deep)}
  .solve{background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:16px 18px;margin:8px 0 16px;box-shadow:0 4px 16px var(--shadow)}
  .practice .solve{margin:10px 0}
  .solve-row{display:flex;flex-wrap:wrap;gap:9px;margin-top:4px}
  .solve-in{flex:1 1 200px;min-width:0;font:inherit;font-size:1rem;padding:10px 13px;border:1.5px solid var(--line);border-radius:9px;background:#fff;color:var(--ink)}
  .solve-in:focus{outline:none;border-color:var(--brand)}
  .solve-check,.solve-show{font:inherit;font-weight:600;font-size:.92rem;border-radius:9px;padding:10px 16px;cursor:pointer;border:1.5px solid var(--brand);transition:.15s}
  .solve-check{background:var(--brand);color:#fff;border-color:var(--brand)}
  .solve-check:hover{transform:translateY(-1px);box-shadow:0 5px 14px rgba(91,75,219,.35)}
  .solve-show{background:transparent;color:var(--brand)}
  .solve-show:hover{background:#f3f1fd}
  .solve-verdict{font-weight:600;margin-top:10px;min-height:0}
  .solve-verdict.ok{color:var(--ok)}.solve-verdict.no{color:var(--no)}
  .solve-sol{margin-top:12px;border-top:1px dashed var(--line);padding-top:12px}

  .practice{margin-top:34px;background:#faf9ff;border:1px solid var(--line);border-radius:16px;padding:18px 20px 8px}
  .practice>h3{margin-top:6px}
  .practice-hint{font-size:.98rem;color:var(--ink-soft);margin-bottom:8px}

  .promptbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 18px}
  .copy-prompt{font:inherit;font-weight:600;font-size:.92rem;border:1.5px solid var(--brand);background:rgba(91,75,219,.08);color:var(--brand);border-radius:999px;padding:9px 16px;cursor:pointer;transition:.15s}
  .copy-prompt::before{content:"\\1F4CB  "}
  .copy-prompt:hover{background:var(--brand);color:#fff}
  .copy-msg{font-family:'JetBrains Mono';font-size:.8rem;color:var(--ok);font-weight:700}

  .endcta{max-width:1180px;margin:24px auto 60px;padding:0 26px}
  .endcta-inner{background:var(--brand);color:#efeafe;border-radius:var(--r);padding:clamp(34px,6vw,58px);position:relative;overflow:hidden}
  .endcta-inner::after{content:"";position:absolute;right:-90px;bottom:-90px;width:300px;height:300px;border-radius:24px;background:var(--accent);opacity:.2;transform:rotate(15deg)}
  .endcta h3{font-family:'Fraunces';font-weight:600;font-size:clamp(1.6rem,4vw,2.3rem);letter-spacing:-.02em;line-height:1.1;max-width:24ch;position:relative;z-index:1}
  .endcta p{color:#d6cdf6;margin-top:12px;max-width:52ch;position:relative;z-index:1}
  .endcta .cta{margin-top:24px;position:relative;z-index:1;background:var(--accent);color:var(--brand-deep)}
  footer{max-width:1180px;margin:0 auto;padding:24px 26px 60px;color:var(--ink-soft);font-size:.84rem;font-family:'JetBrains Mono';border-top:1px solid var(--line)}

  .reveal{opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .6s ease}
  .reveal.in{opacity:1;transform:none}
  .katex{font-size:1.04em}.katex-display{text-align:left!important;margin:.4em 0!important}
  @media(prefers-reduced-motion:reduce){.reveal{opacity:1;transform:none;transition:none}html{scroll-behavior:auto}}

  /* mobile */
  .mtoc{display:none}
  @media(max-width:920px){
    .nav-wrap{padding:10px 12px}.nav{padding:10px 12px 10px 16px}.brand{font-size:1.12rem}
    .hero{padding:28px 18px 14px}.sub{font-size:1.04rem}.meta{font-size:.8rem;gap:10px}
    .wrap{padding:22px 16px 30px}article{max-width:100%;overflow-wrap:break-word}
    .topic-h2{scroll-margin-top:74px}.h3sec{scroll-margin-top:74px}
    .idea,.intro{font-size:1.06rem}.sq{font-size:1.06rem}
    .endcta{padding:0 16px}.endcta-inner{padding:30px 22px}footer{padding:24px 16px 50px}
    .mtoc{display:block;margin:0 0 22px;border:1px solid var(--line);border-radius:14px;background:var(--card);box-shadow:0 4px 16px var(--shadow);overflow:hidden;scroll-margin-top:74px}
    .mtoc>summary{list-style:none;cursor:pointer;padding:14px 18px;font-family:'JetBrains Mono';font-size:.76rem;letter-spacing:.1em;text-transform:uppercase;color:var(--brand);font-weight:700;display:flex;align-items:center;justify-content:space-between}
    .mtoc>summary::-webkit-details-marker{display:none}
    .mtoc>summary::after{content:"\\25be";color:var(--brand-2);transition:transform .2s}
    .mtoc[open]>summary::after{transform:rotate(180deg)}.mtoc[open]>summary{border-bottom:1px solid var(--line)}
    .mtoc-list{padding:8px 16px 14px}
    .mtoc-list .grp{font-family:'JetBrains Mono';font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);opacity:.75;margin:13px 0 3px}
    .mtoc-list a{display:block;color:var(--ink);padding:9px 2px;border-bottom:1px solid #f0eef8;font-size:1rem}
  }
  @media(max-width:560px){
    h1.title{font-size:clamp(2rem,11vw,2.7rem)}
    .solve-row{flex-direction:column;align-items:stretch}.solve-in,.solve-check,.solve-show{width:100%}
    .katex{font-size:1em}
  }
</style>
</head>
<body>
<div id="progress"></div>

<div class="nav-wrap" id="navWrap"><div class="nav-inner">
  <nav class="nav">
    <a class="brand" href="#"><span class="logo">A</span>Ace Aptitude</a>
    <div class="links">${navLinks}</div>
    <div class="nav-right">
      <button class="cta browse-btn" id="browseBtn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="navMenu">Browse topics <span class="chev" aria-hidden="true"></span></button>
    </div>
  </nav>
  <div class="nav-menu" id="navMenu" role="menu" hidden><div class="nm-grid">${navMenuHtml}</div></div>
</div></div>

<header class="hero">
  <div><span class="tag">Placement &amp; Interview Prep</span></div>
  <h1 class="title">Aptitude you <em>solve</em>, not memorise</h1>
  <p class="sub">Each idea in a few lines, shown by a worked example — then you solve one. Miss it and the full reasoning appears. Every chapter ends with problems from gentle to genuinely hard. Built for freshers cracking big-tech.</p>
  <div class="meta"><span>${ORDER.length} topics</span><span class="dot"></span><span>solve-it-yourself</span><span class="dot"></span><span>easy → hard practice</span></div>
</header>

<div class="wrap">
  <aside class="toc" id="contents" aria-label="Table of contents"><h4>Contents</h4>
${toc}
  </aside>
  <article>
${mtoc}
${article}
  </article>
</div>

<section class="endcta"><div class="endcta-inner reveal">
  <h3>Don't read it — do it. Type your answer before you reveal the solution.</h3>
  <p>Attempt first, fail fast, read the reasoning, retry. That loop is how aptitude becomes automatic in the interview.</p>
  <a href="#${ORDER[0] || ''}" class="cta">Start solving</a>
</div></section>

<footer>Aptitude for interviews — concept, example, then you solve. Math by KaTeX.</footer>

<script>
  // KaTeX
  function kx(){ if(window.renderMathInElement){ renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false}); } else { setTimeout(kx,80); } }
  kx();

  // answer normalisation
  function norm(s){
    return String(s||'').toLowerCase()
      .replace(/\\\\,|\\\\!|\\\\ /g,'')
      .replace(/\\b(rs|rupees|rupee|days?|day|hours?|hrs?|hr|minutes?|mins?|seconds?|secs?|km\\/hr|kmph|km|m\\/s|metres?|meters?|cm|years?|yrs?|units?|ways?|degrees?|°)\\b/g,'')
      .replace(/[\\s,₹$%]/g,'')
      .replace(/[()]/g,'')
      .trim();
  }
  document.querySelectorAll('.solve').forEach(function(box){
    var input=box.querySelector('.solve-in'), check=box.querySelector('.solve-check'),
        show=box.querySelector('.solve-show'), verdict=box.querySelector('.solve-verdict'),
        sol=box.querySelector('.solve-sol'), accept=(box.querySelector('.solve-accept').textContent||'').split('|').map(norm).filter(Boolean);
    function reveal(){ sol.hidden=false; }
    check.addEventListener('click', function(){
      var v=norm(input.value);
      if(!v){ verdict.className='solve-verdict no'; verdict.textContent='Type an answer first.'; return; }
      if(accept.indexOf(v)>=0){ verdict.className='solve-verdict ok'; verdict.textContent='✓ Correct — here is the clean solution.'; }
      else { verdict.className='solve-verdict no'; verdict.textContent='✗ Not quite. Read the full step-by-step below.'; }
      reveal();
    });
    show.addEventListener('click', function(){ verdict.className='solve-verdict'; verdict.textContent=''; reveal(); });
    input.addEventListener('keydown', function(e){ if(e.key==='Enter') check.click(); });
  });

  // copy AI-tutor prompt
  document.querySelectorAll('.promptbar').forEach(function(bar){
    var btn=bar.querySelector('.copy-prompt'), src=bar.querySelector('.prompt-src'), msg=bar.querySelector('.copy-msg');
    btn.addEventListener('click', function(){
      var text=src.textContent;
      function done(){ msg.textContent='Copied! Paste into ChatGPT or Claude.'; setTimeout(function(){msg.textContent='';},4000); }
      if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done,function(){fallback();}); }
      else fallback();
      function fallback(){ var ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} document.body.removeChild(ta); done(); }
    });
  });

  // reveal-on-scroll, progress, toc spy
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.06});
  document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
  var bar=document.getElementById('progress');
  addEventListener('scroll',function(){var h=document.documentElement;bar.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';},{passive:true});
  var tl=[].slice.call(document.querySelectorAll('.toc a')), secs=tl.map(function(a){return document.querySelector(a.getAttribute('href'));});
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var id=e.target.id;tl.forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+id);});}});},{rootMargin:'-15% 0px -75% 0px'});
  secs.forEach(function(s){if(s)spy.observe(s);});
  var mtoc=document.querySelector('.mtoc'); if(mtoc){mtoc.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){mtoc.removeAttribute('open');});});}

  // sticky-nav shadow on scroll + Browse mega-menu (works on all screens)
  var navWrap=document.getElementById('navWrap');
  addEventListener('scroll',function(){ if(navWrap) navWrap.classList.toggle('scrolled',(document.documentElement.scrollTop||window.pageYOffset)>8); },{passive:true});
  var browseBtn=document.getElementById('browseBtn'), navMenu=document.getElementById('navMenu');
  function closeMenu(){ if(navMenu) navMenu.hidden=true; if(browseBtn) browseBtn.setAttribute('aria-expanded','false'); }
  if(browseBtn&&navMenu){
    browseBtn.addEventListener('click',function(e){ e.stopPropagation(); if(navMenu.hidden){ navMenu.hidden=false; browseBtn.setAttribute('aria-expanded','true'); } else closeMenu(); });
    navMenu.addEventListener('click',function(e){ if(e.target.closest('a')) closeMenu(); });
    document.addEventListener('click',function(e){ if(navMenu.hidden) return; if(!navMenu.contains(e.target)&&!browseBtn.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeMenu(); });
  }
</script>
</body>
</html>`;

// backup the previous site once, then write
if (fs.existsSync('aptitude-notes-site.html') && !fs.existsSync('aptitude-notes-site-v1.html')) {
  fs.copyFileSync('aptitude-notes-site.html', 'aptitude-notes-site-v1.html');
}
fs.writeFileSync('aptitude-notes-site.html', page, 'utf8');
const nC = topics.reduce((a, t) => a + (t.concepts ? t.concepts.length : 0), 0);
const nP = topics.reduce((a, t) => a + (t.practice ? t.practice.length : 0), 0);
console.log(`built aptitude-notes-site.html — ${ORDER.length} topics, ${nC} concepts, ${nP} practice problems, ${Buffer.byteLength(page)} bytes`);
