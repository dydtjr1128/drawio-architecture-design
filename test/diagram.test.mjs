import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validate,generate,diagramTypes} from '../scripts/build_diagram.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const load=async file=>JSON.parse(await fs.readFile(path.join(root,file),'utf8'));
const clone=x=>structuredClone(x);
for(const type of diagramTypes){
  test(`${type}: valid model and editable connected graph`,async()=>{
    const file=type==='architecture'?'assets/example.json':`assets/examples/${type}.json`;
    const m=await load(file),boxes=validate(m),out=await generate(m,boxes,path.join(root,file));
    assert.match(out.drawio,/<mxGraphModel/);
    for(const n of m.nodes)assert.ok(out.drawio.includes(`id="${n.id}"`));
    for(const e of m.edges){assert.ok(out.drawio.includes(`source="${e.source}" target="${e.target}"`));}
    assert.ok(!out.drawio.includes('C:/Users/'));
  });
}
test('duplicate IDs, parent cycles, missing endpoints and wrong ports are rejected',async()=>{
  const base=await load('assets/examples/flowchart.json');
  let m=clone(base);m.nodes[1].id=m.nodes[0].id;assert.throws(()=>validate(m),/duplicate ID/);
  m=clone(base);m.groups=[{id:'cycle',parent:'cycle',title:'cycle',x:0,y:0,w:100,h:100}];assert.throws(()=>validate(m),/Parent cycle/);
  m=clone(base);m.edges[0].target='missing';assert.throws(()=>validate(m),/Unknown edge endpoint/);
  m=clone(base);m.edges[0].points[0]=[1,1];assert.throws(()=>validate(m),/Non-orthogonal|not on/);
});
test('diamonds and ellipses use shape-aware ports; sequence messages attach to lifelines',async()=>{
  const m=await load('assets/examples/flowchart.json');
  const diamond=m.nodes.find(n=>n.shape==='decision');
  m.edges=[{id:'wrong',source:diamond.id,target:diamond.id,kind:'flow',points:[[diamond.x,diamond.y],[diamond.x,diamond.y+diamond.h]],routing:'straight'}];
  assert.throws(()=>validate(m),/not on/);
  const seq=await load('assets/examples/sequence.json');assert.doesNotThrow(()=>validate(seq));
  seq.edges[0].points[0][0]+=10;assert.throws(()=>validate(seq),/not on/);
});
test('straight branches, arrowless relations and dashed return messages survive export',async()=>{
  const mind=await load('assets/examples/mindmap.json');const out=await generate(mind,validate(mind),path.join(root,'assets/examples/mindmap.json'));
  assert.match(out.drawio,/edgeStyle=none;/);assert.match(out.drawio,/endArrow=none;/);
  const seq=await load('assets/examples/sequence.json');const s=await generate(seq,validate(seq),path.join(root,'assets/examples/sequence.json'));
  assert.match(s.drawio,/endArrow=open;/);assert.match(s.drawio,/dashPattern=8 6;/);
});
test('entity fields and special characters remain separate editable text',async()=>{
  const m=await load('assets/examples/erd.json');m.nodes[0].fields[0]='PK id: UUID & key <external>';
  const out=await generate(m,validate(m),path.join(root,'assets/examples/erd.json'));
  assert.match(out.drawio,/__n_.*_field_0/);assert.match(out.drawio,/UUID &amp; key &lt;external&gt;/);
});
test('unsupported kinds and shapes fail explicitly',async()=>{
  const base=await load('assets/examples/state.json');let m=clone(base);m.nodes[0].shape='unknown';assert.throws(()=>validate(m),/Unknown shape/);
  m=clone(base);m.edges[0].kind='unknown';assert.throws(()=>validate(m),/Unknown edge kind/);
});
test('actors and final states are native editable shapes',async()=>{
  const m={type:'state',title:'상태',width:800,height:500,nodes:[{id:'person',title:'사용자',shape:'actor',x:100,y:180,w:200,h:160},{id:'end',title:'',shape:'final',x:500,y:240,w:40,h:40}],edges:[]};
  const out=await generate(m,validate(m),path.join(root,'test/model.json'));
  assert.match(out.drawio,/__n_person_icon/);assert.match(out.drawio,/__n_end_inner/);
  assert.ok(!out.drawio.includes('undefined'));
});
