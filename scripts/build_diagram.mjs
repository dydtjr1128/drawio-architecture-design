#!/usr/bin/env node
// One explicit layout model -> editable mxGraph XML and an offline PNG preview.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const skillRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\n/g,'&#10;');
const contains = (a,b,eps=.2) => b.x>=a.x-eps && b.y>=a.y-eps && b.x+b.w<=a.x+a.w+eps && b.y+b.h<=a.y+a.h+eps;
const overlap = (a,b) => Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.5 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.5;
const num = v => typeof v==='number' && Number.isFinite(v);
const requireHere = createRequire(import.meta.url);
export const diagramTypes=['architecture','network','flowchart','sequence','erd','state','organization','mindmap'];
const shapes=['card','process','decision','terminator','ellipse','circle','final','entity','lifeline','actor','badge'];
const defaultStyles={
  data:{color:'#2563a6'},analysis:{color:'#ad1457'},control:{color:'#be6c18',dashed:true},
  flow:{color:'#2563a6'},message:{color:'#2563a6',end_arrow:'open'},
  return:{color:'#526477',dashed:true,end_arrow:'open'},transition:{color:'#2563a6'},
  relationship:{color:'#526477',end_arrow:'none'},hierarchy:{color:'#526477',end_arrow:'none'}
};
function shapeOf(n,m){return n.shape||(n.appearance==='badge'?'badge':['architecture','network'].includes(m.type)?'card':'process');}
function edgeStyle(m,e){const kind=e.kind||'data';return {end_arrow:'block',start_arrow:'none',width:2.3,...defaultStyles[kind],...(m.colors?.[kind]?{color:m.colors[kind]}:{}),...m.edge_styles?.[kind],...e.style};}
function onPort(b,p,shape){
  const x=(p[0]-b.x)/b.w,y=(p[1]-b.y)/b.h;
  if(shape==='lifeline')return Math.abs(x-.5)<.001&&p[1]>=b.y+(b.header_h||56)&&y<=1.001;
  if(x<-.001||y<-.001||x>1.001||y>1.001)return false;
  if(['ellipse','circle','final'].includes(shape))return Math.abs((x-.5)**2*4+(y-.5)**2*4-1)<.01;
  if(shape==='decision')return Math.abs(Math.abs(x-.5)*2+Math.abs(y-.5)*2-1)<.01;
  return Math.min(Math.abs(x),Math.abs(y),Math.abs(1-x),Math.abs(1-y))<.001;
}
function segmentHits(a,b,r){
  let lo=0,hi=1;
  for(const [start,delta,min,max] of [[a[0],b[0]-a[0],r.x+2,r.x+r.w-2],[a[1],b[1]-a[1],r.y+2,r.y+r.h-2]]){
    if(Math.abs(delta)<1e-9){if(start<=min||start>=max)return false;continue;}
    const ts=[(min-start)/delta,(max-start)/delta].sort((x,y)=>x-y);lo=Math.max(lo,ts[0]);hi=Math.min(hi,ts[1]);if(lo>=hi)return false;
  }
  return hi>0&&lo<1;
}
const builtin = {
  client:'<rect x="8" y="8" width="48" height="34" rx="3" fill="#eff6ff" stroke="#4c7098" stroke-width="4"/><path d="M32 44v10M18 56h28" stroke="#4c7098" stroke-width="4" stroke-linecap="round"/>',
  download:'<rect x="8" y="8" width="48" height="34" rx="3" fill="#eff6ff" stroke="#4c7098" stroke-width="4"/><path d="M32 44v10M18 56h28M32 15v18m-7-7 7 7 7-7" fill="none" stroke="#4c7098" stroke-width="3"/>',
  user:'<circle cx="32" cy="19" r="10" fill="#607d9b"/><path d="M13 53v-8a19 19 0 0 1 38 0v8z" fill="#607d9b"/>',
  service:'<rect x="10" y="8" width="44" height="48" rx="5" fill="#eaf2fa" stroke="#4c7098" stroke-width="3"/><path d="M20 21h24M20 32h24M20 43h16" stroke="#4c7098" stroke-width="4"/>',
  database:'<path d="M10 14v36c0 10 44 10 44 0V14" fill="#dff1f7" stroke="#3b7d99" stroke-width="3"/><ellipse cx="32" cy="14" rx="22" ry="9" fill="#65b0cc" stroke="#3b7d99" stroke-width="3"/><path d="M10 32c0 10 44 10 44 0" fill="none" stroke="#3b7d99" stroke-width="3"/>',
  queue:'<rect x="4" y="18" width="15" height="28" rx="3" fill="#758ac5"/><rect x="25" y="18" width="15" height="28" rx="3" fill="#758ac5"/><rect x="46" y="18" width="15" height="28" rx="3" fill="#758ac5"/>'
};

function args(argv) {
  const opt={scale:2,force:false};
  for(let i=0;i<argv.length;i++) {
    const a=argv[i];
    if(a==='--force') opt.force=true;
    else if(['--out','--scale','--module-dir','--browser'].includes(a)) {
      if(!argv[i+1] || argv[i+1].startsWith('--')) throw Error(`Missing value for ${a}`);
      opt[a.slice(2)]=argv[++i];
    } else if(a.startsWith('--') || opt.input) throw Error(`Unexpected argument: ${a}`);
    else opt.input=a;
  }
  if(!opt.input) throw Error('Usage: node build_diagram.mjs model.json [--out output-prefix] [--module-dir node_modules] [--browser executable] [--scale 2] [--force]');
  opt.input=path.resolve(opt.input); opt.out=path.resolve(opt.out || opt.input.replace(/\.json$/i,''));
  opt.scale=Number(opt.scale);
  if(!num(opt.scale) || opt.scale<.5 || opt.scale>4) throw Error('Scale must be between 0.5 and 4');
  return opt;
}

export function validate(m) {
  m.type??='architecture';
  if(!diagramTypes.includes(m.type))throw Error(`Unknown diagram type: ${m.type}`);
  if(!num(m.width) || !num(m.height) || m.width<300 || m.height<200) throw Error('Canvas requires numeric width/height (minimum 300 x 200)');
  if(!Array.isArray(m.nodes) || !Array.isArray(m.edges)) throw Error('nodes and edges must be arrays');
  m.groups ??=[]; m.annotations ??=[];
  const ids=new Set(), boxes=new Map([['1',{id:'1',x:0,y:0,w:m.width,h:m.height}]]);
  const claim=id=>{if(!/^[A-Za-z][\w-]*$/.test(id)||ids.has(id)) throw Error(`Invalid or duplicate ID: ${id}`); ids.add(id);};
  for(const o of [...m.groups,...m.nodes]) {
    claim(o.id);
    if(!['x','y','w','h'].every(k=>num(o[k])) || o.w<=0 || o.h<=0) throw Error(`Invalid rectangle: ${o.id}`);
    if(!contains(boxes.get('1'),o)) throw Error(`Outside canvas: ${o.id}`);
    boxes.set(o.id,o);
  }
  const ancestors=id=>{const seen=new Set();while(id && id!=='1'){if(seen.has(id))throw Error(`Parent cycle: ${id}`);seen.add(id);id=boxes.get(id)?.parent||'1';}return seen;};
  for(const o of [...m.groups,...m.nodes]) {
    const parent=boxes.get(o.parent||'1');
    if(!parent) throw Error(`Unknown parent: ${o.id}`);
    if(!contains(parent,o)) throw Error(`Outside parent: ${o.id}`);
    ancestors(o.id);
    if(o.parent && m.nodes.some(n=>n.id===o.parent) && shapeOf(o,m)!=='badge') throw Error(`Only badge nodes can be inside a card: ${o.id}`);
    if(o.details && (!Array.isArray(o.details) || o.details.some(x=>typeof x!=='string'))) throw Error(`details must be strings: ${o.id}`);
  }
  for(const n of m.nodes){
    if(!shapes.includes(shapeOf(n,m)))throw Error(`Unknown shape: ${n.id}`);
    if(['circle','final'].includes(shapeOf(n,m))&&Math.abs(n.w-n.h)>.1)throw Error(`Circle requires equal width/height: ${n.id}`);
    if(n.fields&&(!Array.isArray(n.fields)||n.fields.some(x=>typeof x!=='string')))throw Error(`fields must be strings: ${n.id}`);
  }
  for(let i=0;i<m.nodes.length;i++)for(let j=i+1;j<m.nodes.length;j++) {
    const a=m.nodes[i],b=m.nodes[j];
    if(!ancestors(a.id).has(b.id) && !ancestors(b.id).has(a.id) && overlap(a,b)) throw Error(`Overlapping nodes: ${a.id}, ${b.id}`);
  }
  for(const e of m.edges) {
    claim(e.id);
    if(!m.nodes.some(n=>n.id===e.source)||!m.nodes.some(n=>n.id===e.target)) throw Error(`Unknown edge endpoint: ${e.id}`);
    if(!/^[A-Za-z][\w-]*$/.test(e.kind||'data')||(!defaultStyles[e.kind||'data']&&!m.edge_styles?.[e.kind]))throw Error(`Unknown edge kind: ${e.id}`);
    const style=edgeStyle(m,e);
    if(!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(style.color)||!['none','block','open','diamond','oval'].includes(style.end_arrow)||!['none','block','open','diamond','oval'].includes(style.start_arrow)||!num(style.width)||style.width<=0)throw Error(`Invalid edge style: ${e.id}`);
    if(!Array.isArray(e.points)||e.points.length<2||e.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(num)))throw Error(`Invalid edge points: ${e.id}`);
    for(const [x,y] of e.points)if(x<0||y<0||x>m.width||y>m.height)throw Error(`Edge outside canvas: ${e.id}`);
    if(!['orthogonal','straight'].includes(e.routing||'orthogonal'))throw Error(`Unknown edge routing: ${e.id}`);
    if(e.routing!=='straight')for(let i=1;i<e.points.length;i++)if(e.points[i][0]!==e.points[i-1][0]&&e.points[i][1]!==e.points[i-1][1])throw Error(`Non-orthogonal edge: ${e.id}`);
    for(const [id,p] of [[e.source,e.points[0]],[e.target,e.points.at(-1)]]) {
      const b=boxes.get(id);
      if(!onPort(b,p,shapeOf(b,m)))throw Error(`Edge port is not on ${id} boundary/lifeline: ${e.id}`);
    }
    const allowed=new Set([...ancestors(e.source),...ancestors(e.target)]);
    for(const n of m.nodes.filter(n=>!allowed.has(n.id)&&shapeOf(n,m)!=='lifeline'))for(let i=1;i<e.points.length;i++) {
      if(segmentHits(e.points[i-1],e.points[i],n))throw Error(`Edge crosses unrelated node: ${e.id} -> ${n.id}`);
    }
  }
  for(const a of m.annotations){claim(a.id);if(!['x','y','w','h'].every(k=>num(a[k]))||a.w<=0||a.h<=0||!contains(boxes.get('1'),a))throw Error(`Invalid annotation rectangle: ${a.id}`);if(a.parent&&!boxes.has(a.parent))throw Error(`Unknown annotation parent: ${a.id}`);}
  for(const l of m.legend||[])if(!defaultStyles[l.kind]&&!m.edge_styles?.[l.kind])throw Error(`Unknown legend kind: ${l.kind}`);
  return boxes;
}

async function iconData(n,base) {
  let bytes,mime;
  if(n.icon_path || n.icon?.startsWith('azure-')) {
    const file=n.icon_path?path.resolve(base,n.icon_path):path.join(skillRoot,'assets','icons',`${n.icon}.svg`);
    bytes=await fs.readFile(file);
    if(/\.png$/i.test(file))mime='image/png';
    else if(/\.svg$/i.test(file)) {
      const s=bytes.toString('utf8');
      if(!/<svg\b/.test(s)||/<script\b|<foreignObject\b|\bon\w+\s*=|\b(?:href|xlink:href)\s*=\s*["'](?!#|data:)/i.test(s))throw Error(`Unsupported active/external SVG content for ${n.id}`);
      mime='image/svg+xml';
    } else throw Error(`Only local SVG/PNG icons supported: ${n.id}`);
  } else {
    const art=builtin[n.icon||'service'];
    if(!art)throw Error(`Unknown icon: ${n.icon}`);
    bytes=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${art}</svg>`);mime='image/svg+xml';
  }
  return {svg:`data:${mime};base64,${bytes.toString('base64')}`,mx:mime==='image/svg+xml'?`data:${mime},${encodeURIComponent(bytes.toString('utf8'))}`:`data:${mime},${bytes.toString('base64')}`};
}

export async function generate(m,boxes,input) {
  const colors={data:'#2563a6',analysis:'#ad1457',control:'#be6c18',...m.colors};
  const ink=m.theme?.ink||'#213247',muted=m.theme?.muted||'#526477',font=m.font_family||'Malgun Gothic, Noto Sans KR, sans-serif',mxFont=font.split(',')[0].trim();
  const xml=['<mxCell id="0"/>','<mxCell id="1" parent="0"/>'],bg=[],paths=[],art=[],texts=[],checks=[];
  const markerDefs=[];
  const canvas={x:0,y:0,w:m.width,h:m.height};
  const cell=(id,value,b,style,parent='1',extra='')=>{
    const p=boxes.get(parent)||canvas;
    xml.push(`<mxCell id="${esc(id)}" value="${esc(value)}" style="${esc(style)}" vertex="1" parent="${esc(parent)}" ${extra}><mxGeometry x="${b.x-p.x}" y="${b.y-p.y}" width="${b.w}" height="${b.h}" as="geometry"/></mxCell>`);
  };
  const label=(id,text,b,{size=17,color=muted,bold=false,align='center',parent='1',limit=b,container=null}={})=>{
    if(text===undefined||text===null||text==='')return;
    const lines=String(text).split('\n'),step=size*1.35;
    const x=align==='left'?b.x:align==='right'?b.x+b.w:b.x+b.w/2,y=b.y+(b.h-(lines.length-1)*step)/2+size*.34;
    const spans=lines.map((line,i)=>`<tspan x="${x}" dy="${i?step:0}">${esc(line)}</tspan>`).join('');
    texts.push(`<text data-check="${esc(id)}" x="${x}" y="${y}" font-size="${size}" fill="${esc(color)}" font-weight="${bold?700:400}" text-anchor="${{left:'start',right:'end',center:'middle'}[align]||'middle'}">${spans}</text>`);
    checks.push({id,limit,parent,container});
    cell(id,text,b,`text;html=0;strokeColor=none;fillColor=none;align=${align};verticalAlign=middle;whiteSpace=wrap;overflow=visible;fontFamily=${mxFont};fontSize=${size};fontColor=${color};fontStyle=${bold?1:0};`,parent);
  };
  const divider=(id,points,parent='1',dashed=false)=>{
    const p=boxes.get(parent)||canvas;
    paths.push(`<path d="M${points.map(v=>v.join(',')).join(' L')}" fill="none" stroke="#a7b7c8" stroke-width="1.3"${dashed?' stroke-dasharray="7 6"':''}/>`);
    xml.push(`<mxCell id="${id}" edge="1" parent="${parent}" style="endArrow=none;startArrow=none;strokeColor=#a7b7c8;${dashed?'dashed=1;':''}"><mxGeometry relative="1" as="geometry"><mxPoint x="${points[0][0]-p.x}" y="${points[0][1]-p.y}" as="sourcePoint"/><mxPoint x="${points.at(-1)[0]-p.x}" y="${points.at(-1)[1]-p.y}" as="targetPoint"/></mxGeometry></mxCell>`);
  };
  label('__title',m.title||'다이어그램',{x:55,y:30,w:m.width-110,h:52},{size:34,color:ink,bold:true,align:'left'});
  if(m.subtitle){const w=Math.min(850,m.width-110);label('__subtitle',m.subtitle,{x:m.width-55-w,y:80,w,h:30},{size:16,align:'right'});}
  for(const g of m.groups) {
    const fill=g.fill||'#fbfcfe',stroke=g.stroke||'#cbd6e2';
    bg.push(`<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="1.5"${g.dashed?' stroke-dasharray="8 6"':''}/>`);
    cell(g.id,'',g,`rounded=1;arcSize=2;container=1;collapsible=0;strokeColor=${stroke};fillColor=${fill};${g.dashed?'dashed=1;':''}`,g.parent||'1');
    label(`__g_${g.id}`,g.title,{x:g.x+22,y:g.y+8,w:g.w-44,h:36},{size:19,color:'#446686',bold:true,align:'left',parent:g.id,container:g});
  }
  for(const n of m.nodes) {
    const shape=shapeOf(n,m),badge=shape==='badge',stroke=n.stroke||m.theme?.border||(badge?'#a7bbd0':'#d5dde6'),fill=n.fill||m.theme?.fill||(badge?'#f4f7fb':'#ffffff');
    let mxShape='rounded=1;arcSize=6;',geometry=`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${badge?5:shape==='terminator'?Math.min(n.w,n.h)/2:7}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="1.4"/>`;
    if(['ellipse','circle','final'].includes(shape)){mxShape='shape=ellipse;';geometry=`<ellipse cx="${n.x+n.w/2}" cy="${n.y+n.h/2}" rx="${n.w/2}" ry="${n.h/2}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="1.4"/>`;}
    if(shape==='decision'){mxShape='shape=rhombus;';geometry=`<polygon points="${n.x+n.w/2},${n.y} ${n.x+n.w},${n.y+n.h/2} ${n.x+n.w/2},${n.y+n.h} ${n.x},${n.y+n.h/2}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="1.4"/>`;}
    if(shape==='terminator')mxShape='rounded=1;arcSize=50;';
    if(['lifeline','actor'].includes(shape)){geometry='';mxShape='strokeColor=none;fillColor=none;';}
    bg.push(geometry);
    cell(n.id,'',n,`${mxShape}${['lifeline','actor'].includes(shape)?'':`strokeColor=${stroke};fillColor=${fill};`}`,n.parent||'1');
    if(shape==='final'){
      const b={x:n.x+7,y:n.y+7,w:n.w-14,h:n.h-14};
      bg.push(`<ellipse cx="${n.x+n.w/2}" cy="${n.y+n.h/2}" rx="${b.w/2}" ry="${b.h/2}" fill="${esc(ink)}"/>`);
      cell(`__n_${n.id}_inner`,'',b,`shape=ellipse;strokeColor=none;fillColor=${ink};`,n.id);continue;
    }
    if(badge){label(`__n_${n.id}_title`,n.title,n,{size:n.title_size||15,color:colors.data,bold:true,parent:n.id,container:n});continue;}
    if(shape==='lifeline'){
      const h=n.header_h||56,header={x:n.x,y:n.y,w:n.w,h};
      bg.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${h}" rx="6" fill="${esc(fill)}" stroke="${esc(stroke)}"/>`);
      cell(`__n_${n.id}_header`,'',header,`rounded=1;fillColor=${fill};strokeColor=${stroke};`,n.id);
      divider(`__n_${n.id}_lifeline`,[[n.x+n.w/2,n.y+h],[n.x+n.w/2,n.y+n.h]],n.id,true);
      label(`__n_${n.id}_title`,n.title,{x:n.x+8,y:n.y+4,w:n.w-16,h:h-8},{size:n.title_size||20,color:ink,bold:true,parent:n.id,container:header});continue;
    }
    if(shape==='entity'){
      const hh=n.header_h||42,fields=n.fields||n.details||[],rowH=n.row_height||28;
      label(`__n_${n.id}_title`,n.title,{x:n.x+10,y:n.y+4,w:n.w-20,h:hh-8},{size:n.title_size||20,color:ink,bold:true,parent:n.id,container:n});
      divider(`__n_${n.id}_divider`,[[n.x,n.y+hh],[n.x+n.w,n.y+hh]],n.id);
      for(const [i,text] of fields.entries())label(`__n_${n.id}_field_${i}`,text,{x:n.x+14,y:n.y+hh+8+i*rowH,w:n.w-28,h:rowH},{size:n.detail_size||16,color:muted,align:'left',parent:n.id,container:n});continue;
    }
    if(!['card','actor'].includes(shape)){
      const inset=shape==='decision'?.25:['ellipse','circle'].includes(shape)?.18:0;
      const inner={x:n.x+n.w*inset+10,y:n.y+n.h*inset+5,w:n.w*(1-2*inset)-20,h:n.h*(1-2*inset)-10};
      const lines=(n.details||[]).length,titleH=n.title_h||32,detailH=n.line_height||25,total=titleH+lines*detailH,top=inner.y+(inner.h-total)/2;
      label(`__n_${n.id}_title`,n.title,{x:inner.x,y:top,w:inner.w,h:titleH},{size:n.title_size||20,color:ink,bold:true,parent:n.id,container:inner});
      for(const [i,text] of (n.details||[]).entries())label(`__n_${n.id}_detail_${i}`,text,{x:inner.x,y:top+titleH+i*detailH,w:inner.w,h:detailH},{size:n.detail_size||16,parent:n.id,container:inner});continue;
    }
    const size=n.icon_size||48,icon=await iconData(shape==='actor'?{...n,icon:n.icon||'user'}:n,path.dirname(input)),ib={x:n.x+(n.w-size)/2,y:n.y+13,w:size,h:size};
    if(!contains(n,ib))throw Error(`Icon exceeds parent card: ${n.id}`);
    art.push(`<image x="${ib.x}" y="${ib.y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet" href="${esc(icon.svg)}"/>`);
    cell(`__n_${n.id}_icon`,'',ib,`shape=image;imageAspect=1;aspect=fixed;image=${icon.mx};`,n.id);
    label(`__n_${n.id}_title`,n.title,{x:n.x+8,y:n.y+(n.title_y??66),w:n.w-16,h:n.title_h||28},{size:n.title_size||20,color:ink,bold:true,parent:n.id,container:n});
    for(let i=0;i<(n.details||[]).length;i++) {
      const detail=n.details[i],account=/^(계정|컨테이너):/.test(detail);
      label(`__n_${n.id}_detail_${i}`,detail,{x:n.x+8,y:n.y+(n.detail_y??95)+i*(n.line_height||24),w:n.w-16,h:24},{size:n.detail_size||17,color:account?colors.data:muted,bold:account,parent:n.id,container:n});
    }
    if(n.badge){const b=typeof n.badge==='string'?{text:n.badge}:n.badge;label(`__n_${n.id}_badge`,b.text,{x:n.x,y:n.y-(b.h||30)-8,w:n.w,h:b.h||30},{size:b.size||16,color:colors.data,bold:true,parent:n.id});}
  }
  const edge=(id,points,kind,source,target,options={})=>{
    const {color,dashed:dash,width,end_arrow:end,start_arrow:start}=edgeStyle(m,{kind,...options});
    const marker=(arrow,suffix)=>{
      if(arrow==='none')return '';
      const mid=`arrow-${id}-${suffix}`,shape=arrow==='open'?`<path d="M0 1L9 5L0 9" fill="none" stroke="${color}" stroke-width="1.5"/>`:arrow==='diamond'?`<path d="M0 5L4.5 1L9 5L4.5 9z" fill="${color}"/>`:arrow==='oval'?`<circle cx="5" cy="5" r="4" fill="${color}"/>`:`<path d="M0 1L9 5L0 9z" fill="${color}"/>`;
      markerDefs.push(`<marker id="${mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">${shape}</marker>`);return ` marker-${suffix}="url(#${mid})"`;
    };
    paths.push(`<path d="M${points.map(p=>p.join(',')).join(' L')}" fill="none" stroke="${esc(color)}" stroke-width="${width}" stroke-linejoin="round"${marker(start,'start')}${marker(end,'end')}${dash?' stroke-dasharray="8 6"':''}/>`);
    let attrs='',style=`${options.routing==='straight'?'edgeStyle=none;':'edgeStyle=orthogonalEdgeStyle;'}rounded=0;html=0;endArrow=${end};startArrow=${start};endFill=1;startFill=1;strokeWidth=${width};strokeColor=${color};${dash?'dashed=1;dashPattern=8 6;':''}`,geometry='';
    if(source&&target){
      const a=boxes.get(source),b=boxes.get(target),p=points[0],q=points.at(-1);
      attrs=` source="${esc(source)}" target="${esc(target)}"`;
      style+=`exitX=${(p[0]-a.x)/a.w};exitY=${(p[1]-a.y)/a.h};entryX=${(q[0]-b.x)/b.w};entryY=${(q[1]-b.y)/b.h};exitPerimeter=0;entryPerimeter=0;`;
      if(points.length>2)geometry='<Array as="points">'+points.slice(1,-1).map(([x,y])=>`<mxPoint x="${x}" y="${y}"/>`).join('')+'</Array>';
    }else geometry=`<mxPoint x="${points[0][0]}" y="${points[0][1]}" as="sourcePoint"/><mxPoint x="${points.at(-1)[0]}" y="${points.at(-1)[1]}" as="targetPoint"/>`;
    xml.push(`<mxCell id="${esc(id)}" value="" style="${style}" edge="1" parent="1"${attrs}><mxGeometry relative="1" as="geometry">${geometry}</mxGeometry></mxCell>`);
  };
  for(const e of m.edges){edge(e.id,e.points,e.kind||'data',e.source,e.target,e);if(e.label)label(`__e_${e.id}`,e.label.text,e.label,{size:e.label.size||17,color:edgeStyle(m,e).color,align:e.label.align||'center'});}
  for(const a of m.annotations)label(`__a_${a.id}`,a.text,a,{...a,parent:a.parent||'1'});
  let legendX=55;
  for(const [i,l] of (m.legend||[]).entries()) {
    const x=l.x??legendX,y=l.y??m.height-50,w=l.w||230;
    edge(`__legend_${i}`,[[x,y],[x+65,y]],l.kind);
    label(`__legend_label_${i}`,l.text,{x:x+80,y:y-17,w,h:34},{size:16,align:'left'});legendX=x+w+100;
  }
  if(m.footer){const w=Math.min(600,m.width-110);label('__footer',m.footer,{x:m.width-55-w,y:m.height-67,w,h:34},{size:16,align:'right'});}
  const defs=markerDefs.join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}" viewBox="0 0 ${m.width} ${m.height}"><rect width="100%" height="100%" fill="white"/><defs>${defs}</defs><g font-family="${esc(font)}">${[...bg,...paths,...art,...texts].join('')}</g></svg>`;
  const drawio=`<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net"><diagram id="${m.type}" name="${esc(m.title||'Diagram')}"><mxGraphModel page="1" pageWidth="${m.width}" pageHeight="${m.height}" grid="1" gridSize="10" guides="1" connect="1" arrows="1"><root>${xml.join('')}</root></mxGraphModel></diagram></mxfile>\n`;
  return {svg,drawio,checks};
}

async function playwright(moduleDir) {
  const roots=[moduleDir,process.env.PLAYWRIGHT_MODULE_DIR,...(process.env.NODE_PATH||'').split(path.delimiter)].filter(Boolean);
  const candidates=roots.map(p=>path.join(path.resolve(p),'playwright'));
  candidates.push('playwright');
  for(const p of candidates){try{return requireHere(p);}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}}
  try{return createRequire(path.join(process.cwd(),'package.json'))('playwright');}catch{}
  throw Error('Playwright not found. Locate the bundled node_modules and pass --module-dir, or use a project installation.');
}

async function launch(chromium,executablePath) {
  if(executablePath)return chromium.launch({headless:true,executablePath:path.resolve(executablePath)});
  try{return await chromium.launch({headless:true});}catch(first){
    const candidates=process.platform==='win32'?[path.join(process.env.PROGRAMFILES||'C:/Program Files','Google/Chrome/Application/chrome.exe'),path.join(process.env['PROGRAMFILES(X86)']||'C:/Program Files (x86)','Microsoft/Edge/Application/msedge.exe')]:[];
    for(const file of candidates){try{await fs.access(file);}catch{continue;}return chromium.launch({headless:true,executablePath:file});}
    throw Error(`No Chromium browser available. Pass --browser with an installed executable. ${first.message.split('\n')[0]}`);
  }
}

async function main() {
  if(process.argv.includes('--list-types')){console.log(diagramTypes.join('\n'));return;}
  if(process.argv.includes('--help')||process.argv.includes('-h')){console.log('Usage: node build_diagram.mjs model.json [--out output-prefix] [--scale 2] [--module-dir node_modules] [--browser executable] [--force]\nTypes: '+diagramTypes.join(', '));return;}
  const opt=args(process.argv.slice(2)),m=JSON.parse((await fs.readFile(opt.input,'utf8')).replace(/^\uFEFF/,'')),boxes=validate(m);
  if(m.width*m.height*opt.scale**2>100_000_000)throw Error('PNG exceeds 100 million pixels; reduce canvas or scale');
  const output=['drawio','png','validation.json'].map(ext=>`${opt.out}.${ext}`);
  if(!opt.force)for(const file of output){try{await fs.access(file);}catch{continue;}throw Error(`Output exists: ${path.basename(file)}; use --force to replace only these outputs`);}
  const built=await generate(m,boxes,opt.input),{chromium}=await playwright(opt['module-dir']);
  const browser=await launch(chromium,opt.browser);
  let png,rendered;
  try{
    const page=await browser.newPage({viewport:{width:Math.ceil(m.width),height:Math.ceil(m.height)},deviceScaleFactor:opt.scale});
    await page.route('**/*',route=>route.abort());
    await page.setContent(`<meta charset="utf-8"><style>html,body{margin:0;padding:0;background:white}svg{display:block}</style>${built.svg}`);
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode().catch(()=>{})));});
    rendered=await page.evaluate(()=>[...document.querySelectorAll('[data-check]')].map(el=>{const b=el.getBBox();return{id:el.dataset.check,x:b.x,y:b.y,w:b.width,h:b.height};}));
    const errors=[];
    for(const item of rendered){const def=built.checks.find(c=>c.id===item.id);if(!contains(def.limit,item,1.5))errors.push({id:item.id,error:'Text exceeds reserved area',bounds:item,area:def.limit});if(def.container&&!contains(def.container,item,1.5))errors.push({id:item.id,error:'Text exceeds parent card/group',bounds:item,area:def.container});}
    for(let i=0;i<rendered.length;i++)for(let j=i+1;j<rendered.length;j++)if(overlap(rendered[i],rendered[j]))errors.push({error:'Text overlap',ids:[rendered[i].id,rendered[j].id]});
    for(const item of rendered)if(!contains(boxes.get('1'),item))errors.push({id:item.id,error:'Text outside canvas'});
    if(errors.length)throw Error(`Layout validation failed:\n${JSON.stringify(errors.slice(0,15),null,2)}`);
    // SVG images have their own decode lifecycle; wait for all embedded images.
    await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('svg image')].map(el=>new Promise((resolve,reject)=>{const im=new Image();im.onload=resolve;im.onerror=()=>reject(Error('Embedded icon failed to load'));im.src=el.getAttribute('href');})));});
    png=await page.screenshot({type:'png',animations:'disabled'});
  }finally{await browser.close();}
  const report={type:m.type,components:m.nodes.filter(n=>shapeOf(n,m)!=='badge').length,badges:m.nodes.filter(n=>shapeOf(n,m)==='badge').length,connections:m.edges.length,editable:true,renderer:'shared model / Chromium SVG preview',canvas:[m.width,m.height],png:[Math.ceil(m.width*opt.scale),Math.ceil(m.height*opt.scale)],text_checks:rendered.length,layout_errors:[],separate_svg_created:false};
  await fs.mkdir(path.dirname(opt.out),{recursive:true});
  await fs.writeFile(output[0],built.drawio,'utf8');await fs.writeFile(output[1],png);await fs.writeFile(output[2],JSON.stringify(report,null,2)+'\n','utf8');
  console.log(JSON.stringify({files:output.map(p=>path.basename(p)),...report},null,2));
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
