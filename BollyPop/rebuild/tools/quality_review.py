"""Make the self-contained scorecard from the 80 human-readable criteria."""
import base64
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
sections = {}
for line in (root/'QUALITY.md').read_text().splitlines():
    if line.startswith('## '):
        group = line[3:]
        sections[group] = []
    if line.startswith('| ') and not line.startswith(('| ---','| Parameter')):
        title, state, note, evidence = [s.strip() for s in line[1:-1].split('|')]
        assert state in ('Open','Tested','Reviewed')
        if '/' in evidence:
            assert (root/evidence).exists(), evidence
        sections[group].append(dict(title=title,state=state,note=note,proof=evidence))
assert len(sections)==8 and all(len(group)==10 for group in sections.values())
out, *images = sys.argv[1:]
assert len(images)==2

page = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>BollyPop · Player review</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#fff5f8;font:16px/1.45 system-ui;color:#321832}
main{max-width:1000px;margin:auto;padding:20px}
header{padding:clamp(19px,4vw,40px);display:grid;grid-template-columns:1.6fr 1fr;gap:32px;align-items:center;border-radius:29px;background:radial-gradient(ellipse at 80% 3%,#aa2189,transparent 65%),linear-gradient(135deg,#390c3e,#771348);color:white}
h1{font-size:clamp(33px,6vw,61px);line-height:1;letter-spacing:-.045em;margin:13px 0 22px}
h1 span{color:#ffda56}header p{color:#ffebf5;max-width:44ch}
small{font-size:12px;font-weight:750;text-transform:uppercase;letter-spacing:.11em}
figure{display:flex;justify-content:center;gap:5%;margin:0}
figure div{width:45%;text-align:center;font-size:13px;color:#ffe0eb}
img{width:100%;border-radius:14px;box-shadow:0 4px 16px #38063799;display:block;margin-bottom:7px}
nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:18px 0}
button,select,input{font:inherit;border:1px solid #dec3d5;border-radius:13px;background:white;color:inherit;padding:10px;min-width:0}
button,select{cursor:pointer;font-size:14px;font-weight:650}
button[aria-pressed=true],button#export{background:#951254;color:white;border-color:#951254}
button#export{margin-left:auto}
label{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:650;color:#734262}
input{font-weight:700;text-align:center;padding:8px 4px;width:69px}
input:invalid{outline:2px solid red}
#summary{font-weight:700;color:#ffdf72}#legend{color:#774761;font-size:14px}
h2{font-size:24px;margin:18px 0 6px;letter-spacing:-.028em}
article{border:1px solid #efdae7;border-radius:18px;background:white;padding:0 16px;margin:6px 0 24px}
section{display:grid;grid-template-columns:27px 1fr auto;align-items:center;gap:8px;padding:16px 0}
section+section{border-top:1px solid #ecdce5}
section p{font-size:.94rem;margin:6px 0;color:#633555}
section b{color:#b66d90;align-self:start}h3{font-size:1.03rem;margin:0}
code{color:#7e5271;font-size:.78rem;overflow-wrap:anywhere}
em{display:inline-block;background:#efebfd;color:#5c259f;border-radius:15px;padding:3px 9px;margin-left:6px;font-style:normal;font-size:12px;font-weight:650;vertical-align:middle}
.Tested{background:#dcf8ee;color:#045b4b}.Open{background:#fff1cc;color:#80430b}
.low input{background:#fff3dc}.high input{background:#dcf8ee}
#legend,#feedback{margin:12px 0}#feedback{font-weight:600}
@media(max-width:680px){
main{padding:10px}header{grid-template-columns:1fr;gap:8px}figure{max-width:280px;margin:auto}
article{padding:0 10px}section{grid-template-columns:1fr auto}section b{display:none}label{flex-direction:column}
input{width:58px}button#export{margin-left:0}header p{font-size:.95rem}}
@media print{nav{display:none}section{break-inside:avoid}header{background:white;color:black}header p,#summary{color:black}}
</style></head><body><main>
<header><div><small>BollyPop / Build 13</small><h1>80 ways to <span>play better</span></h1>
<p>Your starting rating was 55/100 overall. The target is at least 90 on every item. Each score is yours to give after playing.</p>
<p>At 360 × 640 the live board grew from 305 to 333 pixels. Challenge a friend opens directly into the lobby in the web edition.</p>
<div id="summary"></div></div>
<figure><div><img alt="Previous opening board" src="data:image/png;base64,@BEFORE">v11</div>
<div><img alt="Revised opening board" src="data:image/png;base64,@AFTER">v12</div></figure></header>
<nav aria-label="Evidence and score filters"></nav>
<div id="legend">Tested covers the local checks shown. Reviewed means design inspection. Open items need additional evidence. Source paths start in the rebuild folder. Scores stay in this browser when storage is available.</div>
<div id="feedback" aria-live="polite"></div><div id="list"></div>
<script>
const sections=@DATA;
const list=document.querySelector('#list'),nav=document.querySelector('nav'), rows=Object.values(sections).flat();
const key='bollypop-review-v12';
let saved={},scores={},filter='All',group='';
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
for(const [i,row] of rows.entries()){
  row.id=i+1;
  if(Number.isInteger(saved[row.id]) && saved[row.id]>=0 && saved[row.id]<=100) scores[row.id]=saved[row.id];
}
function stats(){
  const values=Object.values(scores);
  document.querySelector('#summary').textContent=values.length+' / 80 rated  ·  '+values.filter(x=>x>=90).length+' at target  ·  '+values.filter(x=>x<90).length+' below 90';
  try{localStorage.setItem(key,JSON.stringify(scores))}catch{
    document.querySelector('#feedback').textContent='Storage unavailable. Export scores before closing.'}
}
function matches(r){
  return filter==='All'||r.state===filter||(filter==='Below 90'&&scores[r.id]<90)||(filter==='Unrated'&&scores[r.id]===undefined);
}
function draw(){
  list.replaceChildren();
  for(const button of nav.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',button.dataset.filter===filter);
  for(const [name,set] of Object.entries(sections)){
    if(group && group!==name)continue;
    const items=set.filter(matches);
    if(!items.length)continue;
    const heading=document.createElement('h2');heading.textContent=name;
    const box=document.createElement('article');list.append(heading,box);
    for(const r of items){
      const line=document.createElement('section');
      line.innerHTML='<b>'+String(r.id).padStart(2,'0')+'</b><div><h3>'+r.title+' <em class="'+r.state+'">'+r.state+'</em></h3><p>'+r.note+'</p><code>'+r.proof+'</code></div><label><input min="0" max="100" step="1" type="number" inputmode="numeric" aria-label="Rate '+r.title+'" placeholder="–"> / 100</label>';
      const field=line.querySelector('input');
      field.value=scores[r.id]??'';
      function mark(){line.className=field.value===''||!field.validity.valid?'':field.valueAsNumber>=90?'high':'low'}
      field.oninput=()=>{
        if(field.validity.valid && field.value!=='')scores[r.id]=field.valueAsNumber;else delete scores[r.id];
        mark();stats();
      };
      field.onchange=()=>{if(!matches(r))draw()};
      mark();box.append(line);
    }
  }
  if(!list.children.length)list.textContent='No items match this filter.';
}
for(const name of ['All','Tested','Reviewed','Open','Below 90','Unrated']){
  const btn=document.createElement('button');btn.textContent=name+(['Tested','Reviewed','Open'].includes(name)?' · '+rows.filter(r=>r.state===name).length:'');
  btn.dataset.filter=name;btn.onclick=()=>{filter=name;draw()};nav.append(btn);
}
const select=document.createElement('select');select.setAttribute('aria-label','Category');select.add(new Option('All categories',''));
for(const name of Object.keys(sections))select.add(new Option(name,name));
select.onchange=()=>{group=select.value;draw()};nav.append(select);
const download=document.createElement('button');download.id='export';download.textContent='Export CSV';
download.onclick=()=>{
  const csv=[['ID','Area','Parameter','Status','Evidence','Source','Your rating']];
  for(const [name,set] of Object.entries(sections))for(const r of set)csv.push([r.id,name,r.title,r.state,r.note,r.proof,scores[r.id]??'']);
  const file=csv.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\\r\\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\\uFEFF'+file],{type:'text/csv;charset=utf-8'}));
  a.download='BollyPop-v12-review.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
nav.append(download);stats();draw();
</script></main></body></html>"""
for name, path in zip(('BEFORE', 'AFTER'), images):
    page = page.replace('@'+name, base64.b64encode(Path(path).read_bytes()).decode())
Path(out).write_text(page.replace('@DATA', json.dumps(sections)))
