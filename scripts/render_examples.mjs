import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const files=['assets/example.json',...fs.readdirSync(path.join(root,'assets/examples')).filter(x=>x.endsWith('.json')&&!x.endsWith('.validation.json')).sort().map(x=>'assets/examples/'+x)];
for(const file of files){
  const input=path.join(root,file);
  const result=spawnSync(process.execPath,[path.join(root,'scripts/build_diagram.mjs'),input,'--force'],{encoding:'utf8'});
  if(result.status!==0){console.error(result.stderr);process.exit(result.status||1);}
  const report=JSON.parse(result.stdout);
  console.log(`${report.type}: ${report.components} nodes, ${report.connections} connections, ${report.text_checks} text checks`);
}
