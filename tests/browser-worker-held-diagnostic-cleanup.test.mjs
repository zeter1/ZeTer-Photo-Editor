import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const diagnostic=new URL('../tools/browser-worker-held-diagnostic.mjs',import.meta.url).href;
const fixture=[
  "import cp from 'node:child_process';",
  "import {syncBuiltinESMExports} from 'node:module';",
  "import path from 'node:path';",
  "const [root,mode,diagnostic]=process.argv.slice(1);",
  "const realSpawn=cp.spawn;",
  "process.env.TMPDIR=process.env.TEMP=process.env.TMP=root;",
  "process.env.CHROME_BIN=process.execPath;",
  "cp.spawnSync=()=>mode==='discovery' ? {error:Object.assign(Error('missing browser'),{code:'ENOENT'}),status:null} : {status:0};",
  "cp.spawn=()=>{if(mode==='discovery')throw Error('unexpected launch');return realSpawn(process.execPath,['-e','process.exit(7)'],{stdio:['ignore','ignore','pipe']});};",
  "syncBuiltinESMExports();",
  "process.argv=[process.execPath,'held-diagnostic',path.join(root,'diagnostic.jsonl')];",
  "await import(diagnostic);",
].join('\n');

for(const mode of ['discovery','early-exit']){
  test('289 held diagnostic cleans owned temp directory after '+mode+' failure',async()=>{
    const root=await mkdtemp(path.join(tmpdir(),'zpe-held-cleanup-test-'));
    try{
      // Separate Node process: builtin fault injection cannot affect other tests.
      // No Chromium process is started; early-exit uses a real short-lived Node child.
      const result=spawnSync(process.execPath,['--input-type=module','-e',fixture,root,mode,diagnostic],{
        encoding:'utf8',timeout:15000,
      });
      assert.ifError(result.error);
      assert.equal(result.status,1,result.stdout+'\n'+result.stderr);
      const log=(await readFile(path.join(root,'diagnostic.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
      assert.ok(log.some(r=>r.phase==='diagnostic-error'),'primary diagnostic failure must remain recorded');
      assert.deepEqual((await readdir(root)).sort(),['diagnostic.jsonl'],'failed diagnostic leaked its owned temp directory');
    }finally{
      await rm(root,{recursive:true,force:true});
    }
  });
}
