import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const control=new URL('../tools/browser-worker-control-smoke.mjs',import.meta.url).href;
const fixture=[
  "import cp from 'node:child_process';",
  "import {syncBuiltinESMExports} from 'node:module';",
  "import {EventEmitter} from 'node:events';",
  "import {mkdirSync,writeFileSync,appendFileSync,readFileSync,existsSync} from 'node:fs';",
  "import {fileURLToPath} from 'node:url';",
  "import path from 'node:path';",
  "const [root,mode,control]=process.argv.slice(1);",
  "process.env.TMPDIR=process.env.TEMP=process.env.TMP=root;",
  "process.env.CHROME_BIN=process.execPath;",
  "const log=value=>appendFileSync(path.join(root,'events.txt'),value+'\\n');",
  "cp.spawnSync=()=>({status:0});",
  "cp.spawn=(bin,args)=>{",
  "  const profile=args.find(arg=>arg.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);",
  "  mkdirSync(profile,{recursive:true});",
  "  const marker=path.join(profile,'marker');",
  "  writeFileSync(marker,Buffer.from([0,17,255]));",
  "  const child=new EventEmitter();",
  "  Object.assign(child,{exitCode:null,signalCode:null,killed:false,stderr:new EventEmitter()});",
  "  child.stderr.destroy=()=>log('stderr-released');",
  "  child.unref=()=>log('child-released');",
  "  child.kill=signal=>{",
  "    log(signal); child.killed=true;",
  "    if(mode==='delayed'&&signal==='SIGTERM')setTimeout(()=>{",
  "      log(existsSync(marker)?'at-exit:'+readFileSync(marker).toString('hex'):'at-exit:missing');",
  "      child.signalCode=signal; child.emit('exit',null,signal);",
  "    },150);",
  "    return true;",
  "  };",
  "  setImmediate(()=>child.stderr.emit('data',Buffer.from('DevTools listening on ws://127.0.0.1:1/fake\\n')));",
  "  return child;",
  "};",
  "syncBuiltinESMExports();",
  "globalThis.WebSocket=class {constructor(){throw Error('injected CDP startup failure');}};",
  "process.argv=[process.execPath,fileURLToPath(control),path.join(root,'receipt.json')];",
  "await import(control);",
].join('\n');

for(const mode of ['delayed','unconfirmed']){
  test('Worker control preserves its profile until exit is confirmed: '+mode,async()=>{
    const root=await mkdtemp(path.join(tmpdir(),'zpe-control-cleanup-test-'));
    try{
      // Fault injection in a separate Node process; never launches Chromium or
      // any real child browser, and never opens a WebSocket.
      const result=spawnSync(process.execPath,['--input-type=module','-e',fixture,root,mode,control],{
        encoding:'utf8',timeout:15000,
      });
      assert.ifError(result.error);
      assert.equal(result.status,1,result.stdout+'\n'+result.stderr);
      const events=(await readFile(path.join(root,'events.txt'),'utf8')).trim().split('\n');
      const contents=(await readdir(root)).sort();
      if(mode==='delayed'){
        assert.deepEqual(events,['SIGTERM','at-exit:0011ff'],'profile bytes must survive until the observed exit');
        assert.deepEqual(contents,['events.txt'],'confirmed exit must remove the owned profile');
      }else{
        const dirs=contents.filter(name=>name.startsWith('zpe-003t-control-'));
        assert.equal(dirs.length,1,'unconfirmed exit must retain the owned profile');
        assert.deepEqual(await readFile(path.join(root,dirs[0],'profile','marker')),Buffer.from([0,17,255]));
        assert.deepEqual(events,['SIGTERM','SIGKILL','stderr-released','child-released']);
        assert.match(result.stderr,/Browser profile retained/);
      }
      assert.match(result.stderr,/injected CDP startup failure/,'primary failure must remain visible');
      assert.ok(!contents.includes('receipt.json'),'failed control must not publish a receipt');
    }finally{
      // Only a fake child exists; this test owns and can safely remove root.
      await rm(root,{recursive:true,force:true});
    }
  });
}
