import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createBrowserRendererHeapSampler } from './browser-renderer-heap-sampler.mjs';
import { createBrowserHighDepthFixture } from './browser-high-depth-fixtures.mjs';
import { verifyLargeBrowserPsd16Worker } from './browser-large-psd16-smoke.mjs';
import { verifyBrowserMidKernelCancellation } from './browser-inpaint-mid-kernel-smoke.mjs';
import { verifyBrowserUiLockMidKernel } from './browser-ui-lock-mid-kernel-smoke.mjs';
import { verifyBrowserDelayedRecoveryReloads } from './browser-recovery-reload-smoke.mjs';
import { verifyBrowserWideConnectedNativeUi } from './browser-wide-connected-ui-smoke.mjs';
import { verifyIsolatedRasterClipping } from './browser-isolated-raster-clipping-smoke.mjs';
import { verifyGroupRasterMask, verifyMaskedPassThroughBackdrop } from './browser-group-raster-mask-smoke.mjs';
import { verifyNestedClippedAdjustmentAlpha } from './browser-psd-nested-alpha-smoke.mjs';
import { verifyClippedRasterStack } from './browser-psd-clipped-raster-smoke.mjs';
import { verifyPathsPanelLayout } from './browser-paths-panel-layout-check.mjs';
import { writeWideConnectedBrowserArtifact } from './browser-wide-connected-operation-artifact.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX_URL = process.env.ZPE_SMOKE_URL || pathToFileURL(path.join(ROOT, 'index.html')).href;
const POLL_MS = 50;
const CONDITION_TIMEOUT_MS = 8_000;
// Hosted runners occasionally need more than 10s to expose the DevTools endpoint even when Chrome starts normally.
const DEVTOOLS_TIMEOUT_MS = 20_000;

function fail(message, details = '') {
  const error = new Error(details ? `${message}\n${details}` : message);
  error.name = 'BrowserSmokeError';
  throw error;
}

function commandWorks(candidate) {
  if (!candidate) return false;
  if (path.isAbsolute(candidate) && !existsSync(candidate)) return false;
  const result = spawnSync(candidate, ['--version'], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 4_000,
  });
  return !result.error && result.status === 0;
}

function browserCandidates() {
  const candidates = [process.env.CHROME_BIN].filter(Boolean);
  if (process.platform === 'win32') {
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      candidates.push(
        path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(base, 'Chromium', 'Application', 'chrome.exe'),
        path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      );
    }
    candidates.push('chrome.exe', 'msedge.exe');
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      'google-chrome',
      'chromium',
      'chromium-browser',
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      'google-chrome',
      'google-chrome-stable',
      'chromium',
      'chromium-browser',
    );
  }
  return [...new Set(candidates)];
}

function findBrowser() {
  for (const candidate of browserCandidates()) {
    if (commandWorks(candidate)) return candidate;
  }
  fail('Chrome/Chromium browser not found', 'Set CHROME_BIN to a Chromium-based browser executable.');
}

function waitForDevTools(browser, stderrState) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for DevTools endpoint.\n${stderrState.text.slice(-4_000)}`));
    }, DEVTOOLS_TIMEOUT_MS);

    const onData = chunk => {
      stderrState.text += chunk.toString();
      if (stderrState.text.length > 20_000) stderrState.text = stderrState.text.slice(-20_000);
      const match = stderrState.text.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (!match) return;
      cleanup();
      resolve(match[1]);
    };

    const onExit = (code, signal) => {
      cleanup();
      reject(new Error(`Browser exited before DevTools was ready (code=${code}, signal=${signal}).\n${stderrState.text.slice(-4_000)}`));
    };

    const cleanup = () => {
      clearTimeout(timer);
      browser.stderr.off('data', onData);
      browser.off('exit', onExit);
    };

    browser.stderr.on('data', onData);
    browser.once('exit', onExit);
  });
}

async function waitFor(label, predicate, timeoutMs = CONDITION_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await predicate();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, POLL_MS));
  }
  fail(`Timed out waiting for ${label}`, lastError?.stack || lastError?.message || '');
}

async function waitForPageTarget(browserWs) {
  const endpoint = new URL(browserWs);
  const origin = `http://${endpoint.hostname}:${endpoint.port}`;
  return waitFor('page target', async () => {
    const response = await fetch(`${origin}/json/list`);
    if (!response.ok) return null;
    const targets = await response.json();
    return targets.find(target => target.type === 'page' && target.webSocketDebuggerUrl) || null;
  });
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.eventHandlers = new Set();
    ws.addEventListener('message', event => this.#onMessage(event));
    ws.addEventListener('close', () => {
      for (const request of this.pending.values()) request.reject(new Error('DevTools WebSocket closed'));
      this.pending.clear();
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out connecting to DevTools WebSocket')), 5_000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
      ws.addEventListener('error', event => {
        clearTimeout(timer);
        reject(event.error || new Error('DevTools WebSocket error'));
      }, { once: true });
    });
    return new CdpClient(ws);
  }

  #onMessage(event) {
    const message = JSON.parse(String(event.data));
    if (message.id) {
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(`${request.method}: ${message.error.message}`));
      else request.resolve(message.result);
      return;
    }
    for (const handler of this.eventHandlers) handler(message.method, message.params || {});
  }

  onEvent(handler) {
    this.eventHandlers.add(handler);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timed out waiting for DevTools response: ${method}`));
      }, 8_000);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

function exceptionText(details = {}) {
  return details.exception?.description || details.text || 'Unknown runtime exception';
}

function consoleText(args = []) {
  return args.map(arg => arg.value ?? arg.description ?? arg.type).join(' ');
}

async function evaluate(client, expression) {
  const response = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  });
  if (response.exceptionDetails) fail('Browser evaluation failed', exceptionText(response.exceptionDetails));
  return response.result?.value;
}

function assert(condition, message, details = '') {
  if (!condition) fail(message, details);
}

function assertNoBrowserErrors(errors, stderrState) {
  if (!errors.length) return;
  fail('Browser reported runtime errors', `${errors.join('\n')}\n\nBrowser stderr tail:\n${stderrState.text.slice(-3_000)}`);
}


async function verifyRecoveryIndexedDb(client) {
  // Real production storage + controller sources inside the file:// Chromium page.
  // The fixture's session ports are synthetic; IndexedDB transactions are not.
  const sources = await Promise.all([
    readFile(path.join(ROOT, 'src/core/recovery.js'), 'utf8'),
    readFile(path.join(ROOT, 'src/workspace/recovery-controller.js'), 'utf8'),
  ]);
  const storageSource = sources[0].replace(/^export /gm, '');
  const recoverySource = sources.map(source => source.replace(/^export /gm, '')).join('\n');
  async function browserRecoveryProbe() {
    const key = 'workspace:zpe-smoke-recovery-current';
    const foreignKey = 'workspace:zpe-smoke-recovery-foreign';
    const initialSnapshot = name => [{ name, snapshot: JSON.stringify({ name }) }];
    await saveRecoverySnapshot(initialSnapshot('До отказа'), { activeIndex:0 }, { key });
    await saveRecoverySnapshot(initialSnapshot('Соседний документ'), { activeIndex:0 }, { key:foreignKey });

    const originalTransaction = IDBDatabase.prototype.transaction;
    let abortNext = true;
    let writes = 0;
    const warnings = [];
    let currentTime = 100_000;
    const documentState = { name:'Первая несохранённая правка' };
    IDBDatabase.prototype.transaction = function(storeNames, mode, ...rest) {
      const transaction = originalTransaction.call(this, storeNames, mode, ...rest);
      if (this.name === 'zeter-photo-editor' && mode === 'readwrite') {
        writes += 1;
        if (abortNext) {
          abortNext = false;
          queueMicrotask(() => transaction.abort());
        }
      }
      return transaction;
    };
    try {
      const controller = createRecoveryController({
        storage: { save:saveRecoverySnapshot, loadAll:loadRecoverySnapshots, clear:clearRecoverySnapshot },
        projects: { snapshot:doc => JSON.stringify({ name:doc.name }), sanitize:doc => doc },
        sessions: {
          getAll:() => [{ id:'smoke-session', dirty:true, doc:documentState }],
          replaceAll:() => {}, getActiveId:() => 'smoke-session',
          setActiveId:() => {}, syncCurrent:() => {}, build:() => ({}), load:() => {},
        },
        ui: { toast:(message, type) => warnings.push({ message, type }) },
        createKey:() => key, now:() => currentTime, consoleRef: { warn:() => {} },
      });
      controller.queueRecovery({ immediate:true });
      await controller.whenIdle();
      const afterAbort = (await loadRecoverySnapshots()).find(item => item.key === key)?.record;
      const unavailable = !controller.isStorageAvailable();
      const afterAbortName = JSON.parse(afterAbort.documents[0].snapshot).name;
      documentState.name = 'Правка до cooldown';
      controller.queueRecovery({ immediate:true });
      await controller.whenIdle();
      const noEarlyRetry = writes === 1;
      currentTime += RECOVERY_RETRY_COOLDOWN_MS + 1;
      await new Promise(resolve => setTimeout(resolve, 60));
      const noBackgroundRetry = writes === 1;
      documentState.name = 'После восстановления записи';
      controller.queueRecovery({ immediate:true });
      await controller.whenIdle();
      const afterRetry = await loadRecoverySnapshots();
      const current = afterRetry.find(item => item.key === key)?.record;
      const foreign = afterRetry.find(item => item.key === foreignKey)?.record;
      return {
        unavailable, afterAbortName, noEarlyRetry, noBackgroundRetry,
        availableAgain:controller.isStorageAvailable(), writes,
        savedName:JSON.parse(current.documents[0].snapshot).name,
        foreignName:JSON.parse(foreign.documents[0].snapshot).name, warnings,
      };
    } finally {
      IDBDatabase.prototype.transaction = originalTransaction;
    }
  }
  console.log('Recovery IndexedDB browser probe: transaction abort and retry');
  const initial = await evaluate(client, '(async () => {\n' + recoverySource + '\nreturn (' + browserRecoveryProbe.toString() + ')();\n})()');
  assert(initial.unavailable && initial.afterAbortName === 'До отказа',
    'Aborted IndexedDB transaction must preserve previous recovery record', JSON.stringify(initial));
  assert(initial.noEarlyRetry && initial.noBackgroundRetry && initial.writes === 2,
    'Recovery must await a new dirty event after cooldown without an automatic retry loop', JSON.stringify(initial));
  assert(initial.availableAgain && initial.savedName === 'После восстановления записи',
    'Authorized dirty change must replace recovery after cooldown', JSON.stringify(initial));
  assert(initial.foreignName === 'Соседний документ' && initial.warnings.filter(item => item.type === 'warn').length === 1,
    'Abort must preserve other window key and warn only once', JSON.stringify(initial));

  console.log('Recovery IndexedDB browser probe: retry passed; checking reload');
  let sawPageLoad = false;
  let reloadDialogError = null;
  client.onEvent((method, params) => {
    if (method === 'Page.loadEventFired') sawPageLoad = true;
    if (method === 'Page.javascriptDialogOpening' && params.type === 'beforeunload') {
      client.send('Page.handleJavaScriptDialog', { accept:true }).catch(error => { reloadDialogError = error; });
    }
  });
  // Unlike Runtime.evaluate(location.reload()), Page.reload does not await a
  // promise in a JS execution context that is about to be destroyed.
  await client.send('Page.reload', { ignoreCache:true });
  await waitFor('recovery IndexedDB fixture reload', () => {
    if (reloadDialogError) throw reloadDialogError;
    return sawPageLoad;
  });
  async function browserRecoveryReadbackProbe() {
    const entries = await loadRecoverySnapshots();
    const current = entries.find(item => item.key === 'workspace:zpe-smoke-recovery-current')?.record;
    const foreign = entries.find(item => item.key === 'workspace:zpe-smoke-recovery-foreign')?.record;
    const currentName = current && JSON.parse(current.documents[0].snapshot).name;
    const foreignName = foreign && JSON.parse(foreign.documents[0].snapshot).name;
    await clearRecoverySnapshot({ key:'workspace:zpe-smoke-recovery-current' });
    await clearRecoverySnapshot({ key:'workspace:zpe-smoke-recovery-foreign' });
    return { currentName, foreignName };
  }
  const persisted = await evaluate(client, '(async () => {\n' + storageSource + '\nreturn (' + browserRecoveryReadbackProbe.toString() + ')();\n})()');
  assert(persisted.currentName === 'После восстановления записи' && persisted.foreignName === 'Соседний документ',
    'Recovery and separate window key must survive file:// reload', JSON.stringify(persisted));
}

const editControlStateExpression = `(() => {
  const ids = ['blendMode','layerOpacity','renameLayerBtn','duplicateLayerBtn','deleteLayerBtn','layerUpBtn','layerDownBtn','resetColorEffectsBtn'];
  return Object.fromEntries(ids.map(id => [id, document.getElementById(id)?.disabled ?? null]));
})()`;

const layerMenuStateExpression = `(() => {
  const layerButton = document.querySelector('.menu-button[data-menu="layer"]');
  layerButton?.click();
  return Object.fromEntries([...document.querySelectorAll('#menuPopover .menu-item')].map(button => [
    button.querySelector('span')?.textContent || '',
    button.disabled,
  ]));
})()`;

// Real file:// UI import, PSD/PSB decoder, native 16/32-bit persistence and
// rendered canvas preview. These small *ZeTer-generated* files intentionally
// do not claim Adobe cross-app parity or the tiled >8 MiB import threshold.
async function verifyBrowserHighDepthPsdPsbImport(client) {
  for (const key of ['rgb16','rgb32psb']) {
    const fixture=createBrowserHighDepthFixture(key);
    const encoded=Buffer.from(fixture.bytes).toString('base64');
    const documentName=fixture.filename.replace(/\.ps[db]$/i,'');
    const dispatched=await evaluate(client, `(() => {
      const binary=atob(${JSON.stringify(encoded)});
      const bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
      const input=document.querySelector('#fileInput');
      const transfer=new DataTransfer();
      transfer.items.add(new File([bytes],${JSON.stringify(fixture.filename)},{
        type:'image/vnd.adobe.photoshop',
      }));
      input.files=transfer.files;
      const receivedName=input.files[0]?.name;
      const oldConfirm=window.confirm;
      window.confirm=()=>true;
      try {input.dispatchEvent(new Event('change',{bubbles:true}));}
      finally {window.confirm=oldConfirm;}
      return {name:receivedName,bytes:bytes.byteLength};
    })()`);
    assert(dispatched.name===fixture.filename && dispatched.bytes===fixture.bytes.byteLength,
      'PSD/PSB UI input must receive exact fixture bytes',JSON.stringify(dispatched));
    await waitFor(`Stage 003 browser import ${fixture.filename}`,async()=>evaluate(client,
      `document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') &&
       document.querySelectorAll('.layer-row').length===1 &&
       document.querySelector('#editorCanvas').width===${fixture.width}`),15_000);
    await waitFor(`Stage 003 browser preview ${fixture.filename}`,async()=>evaluate(client,
      `(() => {
        const canvas=document.querySelector('#editorCanvas');
        if(canvas.width!==${fixture.width}||canvas.height!==${fixture.height})return false;
        const pixel=canvas.getContext('2d').getImageData(${fixture.defectX},${fixture.defectY},1,1).data;
        return pixel[0]>100 && pixel[0]>pixel[1] && pixel[0]>pixel[2];
      })()`),15_000);
    // Verify the actual editor's persisted native bytes using its File > Save
    // Project command. The application bundle is IIFE-scoped: production
    // internal state is deliberately NOT exposed as a debug global.
    const native=await evaluate(client,`(async () => {
      let savedBlob=null;
      const original=URL.createObjectURL;
      URL.createObjectURL=function(blob,...args) {
        if(blob instanceof Blob && blob.type==='application/json')savedBlob=blob;
        return original.call(URL,blob,...args);
      };
      try {
        document.querySelector('.menu-button[data-menu="file"]').click();
        const save=[...document.querySelectorAll('#menuPopover .menu-item')].find(
          button=>button.querySelector('span')?.textContent?.startsWith('Сохранить проект'));
        if(!save || save.disabled)return {error:'Save Project UI item unavailable'};
        save.click();
        if(!savedBlob)return {error:'Save Project did not produce a JSON Blob'};
        const project=JSON.parse(await savedBlob.text());
        const layer=project.layers.find(value=>value.name==='Stage 003 native layer');
        const source=layer?.highDepthSource;
        if(!source)return {error:'Imported raster layer has no high-depth source',name:project.name,
          layers:project.layers.map(item=>item.name)};
        const raw=atob(source.dataUrl.split(',')[1]);
        const bytes=Uint8Array.from(raw,char=>char.charCodeAt(0));
        const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
        const sampleAt=pixel=>Array.from({length:${fixture.channels}},(_,ch)=>{
          const byte=(pixel*${fixture.channels}+ch)*(${fixture.bitsPerChannel}/8);
          return ${fixture.bitsPerChannel}===16
            ? view.getUint16(byte,true)
            : view.getFloat32(byte,true);
        });
        return {
          name:project.name,model:source.model,bits:source.bitsPerChannel,
          sampleType:source.sampleType,sourceKind:source.kind,rawBytes:source.rawBytes,
          normal:sampleAt(0),
          damaged:sampleAt(${fixture.defectY}*${fixture.width}+${fixture.defectX}),
        };
      } finally {
        URL.createObjectURL=original;
      }
    })()`);
    assert(native.name===documentName && native.model==='rgb' &&
      native.bits===fixture.bitsPerChannel &&
      native.sampleType===(fixture.bitsPerChannel===16?'uint':'float') &&
      native.sourceKind==='zpe-pixel-buffer-source-v1' &&
      native.rawBytes===fixture.width*fixture.height*fixture.channels*(fixture.bitsPerChannel/8) &&
      JSON.stringify(native.normal)===JSON.stringify(fixture.normal) &&
      JSON.stringify(native.damaged)===JSON.stringify(fixture.damaged),
      'File > Save Project must preserve native PSD/PSB samples after UI import and preview',
      JSON.stringify({file:fixture.filename,native}));
    console.log('Stage 003 file:// Photoshop-format high-depth import smoke:',JSON.stringify({
      fixture:fixture.filename,bits:fixture.bitsPerChannel,version:fixture.version,
      sampleType:native.sampleType,sourceKind:native.sourceKind,
      provenance:'ZeTer synthetic writer; not an Adobe Photoshop authored golden',
    }));
  }
}

async function runSmoke() {
  const browserExecutable = findBrowser();
  const profileDir = await mkdtemp(path.join(os.tmpdir(), 'zpe-browser-smoke-'));
  const stderrState = { text: '' };
  const browserArgs = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-dev-shm-usage',
    'about:blank',
  ];
  const runningInGithubActionsLinux = process.platform === 'linux' && process.env.GITHUB_ACTIONS === 'true';
  if (process.getuid?.() === 0 || runningInGithubActionsLinux) browserArgs.unshift('--no-sandbox');

  const browser = spawn(browserExecutable, browserArgs, {
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
  });
  const errors = [];
  let client = null;
  let browserClient = null;

  try {
    const browserWs = await waitForDevTools(browser, stderrState);
    const target = await waitForPageTarget(browserWs);
    client = await CdpClient.connect(target.webSocketDebuggerUrl);
    client.onEvent((method, params) => {
      if (method === 'Runtime.exceptionThrown') errors.push(`exception: ${exceptionText(params.exceptionDetails)}`);
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(`console.error: ${consoleText(params.args)}`);
    });

    await Promise.all([
      client.send('Runtime.enable'),
      client.send('Page.enable'),
    ]);
    const blockedStorage = process.env.ZPE_BLOCKED_STORAGE_BROWSER_ONLY === '1';
    if (blockedStorage) await client.send('Page.addScriptToEvaluateOnNewDocument', {
      source: "Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Storage is disabled','SecurityError');}})",
    });
    const navigation = await client.send('Page.navigate', { url: INDEX_URL });
    if (navigation.errorText) fail('Browser could not open the editor', `${navigation.errorText}: ${INDEX_URL}`);

    const bootstrapState = await waitFor('editor bootstrap', async () => {
      if (errors.length) return 'runtime-error';
      return evaluate(client, `(() => {
        const state=document.documentElement?.dataset.appReady;
        return state === 'true' || state === 'error' ? state : '';
      })()`);
    });
    if (bootstrapState === 'runtime-error') {
      fail('Editor runtime failed before bootstrap', `${errors.join('\n')}\n\nBrowser stderr tail:\n${stderrState.text.slice(-3_000)}`);
    }
    if (bootstrapState === 'error') {
      const fatalText = await evaluate(client, `document.querySelector('.fatal-error')?.textContent || 'Unknown bootstrap failure'`);
      fail('Editor bootstrap failed', `${fatalText}\n${errors.join('\n')}\n\nBrowser stderr tail:\n${stderrState.text.slice(-3_000)}`);
    }
    assertNoBrowserErrors(errors, stderrState);

    if (blockedStorage) {
      const result = await evaluate(client, `(() => {
        let blocked=false;
        try { void window.localStorage; } catch(error) { blocked=error.name==='SecurityError'; }
        document.querySelector('#editorSettingsBtn')?.click();
        const dialog=document.querySelector('#editorSettings'), mode=document.querySelector('#processingMode');
        const settingsOpen=dialog?.open===true;
        const initialMode=mode?.value;
        mode.value='cpu'; mode.dispatchEvent(new Event('change'));
        const temporary=mode.value==='cpu' && document.querySelector('#settingsNotice')?.textContent.includes('Браузер не разрешил сохранить настройки');
        document.querySelector('#settingsClose')?.click();
        document.querySelector('#editorSettingsBtn')?.click();
        const retained=dialog?.open===true && mode.value==='cpu';
        document.querySelector('#settingsClose')?.click();
        document.querySelector('.menu-button[data-menu="help"]')?.click();
        [...document.querySelectorAll('#menuPopover .menu-item')].find(button=>button.querySelector('span')?.textContent==='Центр обучения')?.click();
        const modal=document.querySelector('.learning-center-modal');
        const learning=modal?.querySelectorAll('[data-learning-lesson-id]').length===10;
        modal?.querySelector('[data-close]')?.click();
        return {blocked,settingsOpen,initialMode,temporary,retained,learning,ready:document.documentElement.dataset.appReady,protocol:location.protocol};
      })()`);
      assert(result.blocked && result.settingsOpen && result.initialMode==='auto' && result.temporary &&
        result.retained && result.learning && result.ready==='true' && result.protocol==='file:',
        'Blocked localStorage getter must preserve usable file:// startup and settings', JSON.stringify(result));
      const submitted = await evaluate(client, `(() => {
        document.querySelector('.menu-button[data-menu="file"]')?.click();
        const item=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.querySelector('span')?.textContent?.startsWith('Новый'));
        if(!item||item.disabled)return false;
        item.click();
        const form=document.querySelector('.modal[aria-label="Новый документ"]');
        if(!form)return false;
        form.elements.namedItem('width').value='37';
        form.elements.namedItem('height').value='29';
        form.elements.namedItem('name').value='Storage control';
        form.requestSubmit();
        return true;
      })()`);
      assert(submitted,'Blocked localStorage must permit File New');
      await waitFor('new document under blocked storage',()=>evaluate(client,
        "document.querySelector('#editorCanvas').width===37 && document.querySelector('#editorCanvas').height===29 && document.querySelectorAll('#docTabs .doc-tab').length===1 && !document.querySelector('#modalRoot [role=dialog]')"));
      assertNoBrowserErrors(errors, stderrState);
      console.log('Blocked localStorage getter file:// startup, temporary settings, Learning Center, File New PASS:', JSON.stringify(result));
      return;
    }

    if (process.env.ZPE_PATHS_PANEL_LAYOUT_BROWSER_ONLY === '1') {
      await verifyPathsPanelLayout(client, { evaluate, assert, waitFor });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    if (process.env.ZPE_PSD_CLIPPED_RASTER_BROWSER_ONLY === '1') {
      await verifyClippedRasterStack(client, { evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }
    if (process.env.ZPE_PSD_NESTED_ALPHA_BROWSER_ONLY === '1') {
      await verifyNestedClippedAdjustmentAlpha(client, { evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    if (process.env.ZPE_PSD_GROUP_MASK_BROWSER_ONLY === '1') {
      await verifyGroupRasterMask(client, { evaluate, waitFor, assert });
      await verifyMaskedPassThroughBackdrop(client, { evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    if (process.env.ZPE_PSD_ISOLATED_CLIPPING_BROWSER_ONLY === '1') {
      await verifyIsolatedRasterClipping(client, { evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    // CAP-MASK-VD: real file:// mask rendering, inspector, History and project IO.
    if (process.env.ZPE_VECTOR_MASK_BROWSER_ONLY === '1') {
      const maskFixture = await evaluate(client, `(() => {
        const layer={id:'vm-density-shape',type:'shape',name:'Vector density E2E',
          shape:'rect',fill:'#ff0000',stroke:'transparent',strokeWidth:0,
          x:0,y:0,width:100,height:100,visible:true,locked:false,
          scaleX:1,scaleY:1,rotation:0,opacity:1,blendMode:'source-over',
          vectorMask:{enabled:true,invert:false,linked:true,subpaths:[{
            operation:'add',closed:true,points:[
              {x:30,y:30},{x:70,y:30},{x:70,y:70},{x:30,y:70},
            ],
          }]},
        };
        const project={version:1,name:'Vector mask controls E2E',width:100,height:100,
          background:'transparent',selectedLayerId:layer.id,groups:[],layers:[layer]};
        const input=document.querySelector('#projectInput'),transfer=new DataTransfer();
        transfer.items.add(new File([JSON.stringify(project)],'vector-mask.zpe',{type:'application/json'}));
        input.files=transfer.files;
        input.dispatchEvent(new Event('change',{bubbles:true}));
        return true;
      })()`);
      assert(maskFixture,'CAP-MASK-VD fixture created');
      await waitFor('Vector-mask project import', async()=>evaluate(client,
        "Boolean(document.querySelector('.layer-row.selected')?.textContent.includes('Vector density E2E'))"));
      const maskPixels=()=>evaluate(client,`(() => {
        const canvas=document.querySelector('#editorCanvas'),ctx=canvas.getContext('2d');
        const alpha=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
        return {w:canvas.width,h:canvas.height,outside:alpha(10,50),
          edge:alpha(30,50),inside:alpha(50,50)};
      })()`);
      await waitFor('Vector mask initial composite',async()=>{
        const p=await maskPixels();
        return p.w===100&&p.h===100&&p.inside>240&&p.outside<20;
      });
      const baseline=await maskPixels();
      const openInspector=()=>evaluate(client,`(() => {
        document.querySelector('[data-menu="layer"]').click();
        const button=[...document.querySelectorAll('.menu-item')].find(
          item=>item.textContent.includes('Параметры векторной маски'));
        if(!button||button.disabled)return false;
        button.click();
        return Boolean(document.querySelector('[role="dialog"][aria-label="Параметры векторной маски"]'));
      })()`);
      assert(await openInspector(),'Vector mask inspector opens from actual Layer menu');
      const modalValues=await evaluate(client,`(() => {
        const modal=document.querySelector('[role="dialog"][aria-label="Параметры векторной маски"]');
        const values={density:modal.elements.density.value,feather:modal.elements.feather.value};
        modal.elements.density.value='50';
        modal.elements.feather.value='8';
        modal.requestSubmit();
        return values;
      })()`);
      assert(modalValues.density==='100'&&modalValues.feather==='0',
        'Legacy vector mask uses default inspector controls',JSON.stringify(modalValues));
      await waitFor('Vector mask density+feather committed',async()=>{
        const p=await maskPixels();
        const history=await evaluate(client,
          "document.querySelector('#historyList .history-row.current')?.textContent||''");
        return p.outside>90&&p.outside<165&&p.inside>240&&p.edge>p.outside&&p.edge<240&&
          history.includes('Параметры векторной маски');
      });
      const edited=await maskPixels();
      const historyState=()=>evaluate(client,`(() => ({
        rows:document.querySelectorAll('#historyList .history-row').length,
        current:document.querySelector('#historyList .history-row.current')?.textContent||'',
      }))()`);
      assert((await historyState()).rows===2,'One inspector submit adds one History entry');
      await evaluate(client,"document.querySelector('#undoBtn').click(); true");
      await waitFor('Vector Mask Undo',async()=>{
        const p=await maskPixels();return Math.abs(p.outside-baseline.outside)<5&&p.inside>240;
      });
      await evaluate(client,"document.querySelector('#redoBtn').click(); true");
      await waitFor('Vector Mask Redo',async()=>{
        const p=await maskPixels();return Math.abs(p.outside-edited.outside)<5&&Math.abs(p.edge-edited.edge)<5;
      });
      await evaluate(client,`(() => {
        const original=URL.createObjectURL;
        window.__vmOriginalCreateUrl=original;
        URL.createObjectURL=function(blob){window.__vmSavedBlob=blob;return original.call(this,blob);};
        return true;
      })()`);
      await client.send('Input.dispatchKeyEvent',{type:'keyDown',key:'s',code:'KeyS',windowsVirtualKeyCode:83,modifiers:2});
      await client.send('Input.dispatchKeyEvent',{type:'keyUp',key:'s',code:'KeyS',windowsVirtualKeyCode:83,modifiers:2});
      const saved=await evaluate(client,`(async()=>{
        URL.createObjectURL=window.__vmOriginalCreateUrl;
        const blob=window.__vmSavedBlob;if(!blob)return null;
        const project=JSON.parse(await blob.text());
        return project.layers.find(layer=>layer.id==='vm-density-shape')?.vectorMask;
      })()`);
      assert(saved?.density===.5&&saved?.feather===8&&saved.subpaths?.length===1,
        'Actual downloaded .zpe stores vector controls and geometry',JSON.stringify(saved));
      await evaluate(client,`(() => {
        const input=document.querySelector('#projectInput'),transfer=new DataTransfer();
        transfer.items.add(new File([window.__vmSavedBlob],'vm-reopened.zpe',{type:'application/json'}));
        input.files=transfer.files;
        const before=window.confirm;window.confirm=()=>true;
        try{input.dispatchEvent(new Event('change',{bubbles:true}));}
        finally{window.confirm=before;}
        return true;
      })()`);
      await waitFor('Vector Mask reopen composite',async()=>{
        const h=await historyState(),p=await maskPixels();
        return h.rows===1&&h.current.includes('Открыть проект')&&
          Math.abs(p.outside-edited.outside)<5&&Math.abs(p.edge-edited.edge)<5;
      });
      assert(await openInspector(),'Reopened vector mask inspector opens');
      const reopened=await evaluate(client,`(() => {
        const modal=document.querySelector('[role="dialog"][aria-label="Параметры векторной маски"]');
        const values=[modal.elements.density.value,modal.elements.feather.value];
        modal.querySelector('[data-cancel]').click();return values;
      })()`);
      assert(reopened[0]==='50'&&reopened[1]==='8',
        'Reopened .zpe restores editable inspector values',JSON.stringify(reopened));
      assertNoBrowserErrors(errors,stderrState);
      console.log('CAP-MASK-VD Chromium file:// alpha render / inspector / History / Undo / Redo / .zpe save+reopen PASS');
      return;
    }

    // CAP-ADJ: genuine file:// typed Adjustment creation and editable Levels.
    if (process.env.ZPE_ADJUSTMENT_CREATE_BROWSER_ONLY === '1') {
      const { verifyBrowserAdjustmentCreation } = await import('./browser-adjustment-create-check.mjs');
      await verifyBrowserAdjustmentCreation({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    if (process.env.ZPE_ADJUSTMENT_STACK_BROWSER_ONLY === '1') {
      const { verifyBrowserAdjustmentStack } = await import('./browser-adjustment-stack-check.mjs');
      await verifyBrowserAdjustmentStack({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    if (process.env.ZPE_ADJUSTMENT_PSD_UI_BROWSER_ONLY === '1') {
      const { verifyBrowserAdjustmentPsdUi } = await import('./browser-adjustment-psd-ui-check.mjs');
      await verifyBrowserAdjustmentPsdUi({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    // CAP-RAW-DNG: real file:// sensor bytes, controls, History and native project.
    if (process.env.ZPE_RAW_DNG_BROWSER_ONLY === '1') {
      const {verifyBrowserRawDng}=await import('./browser-raw-dng-check.mjs');
      await verifyBrowserRawDng({client,evaluate,waitFor,assert});
      assertNoBrowserErrors(errors,stderrState);
      return;
    }

    // CAP-BEZ: Shape and Saved Path node insertion/deletion via real Chrome file://.
    if (process.env.ZPE_PATH_NODE_EDIT_BROWSER_ONLY === '1') {
      const { verifyBrowserPathNodeEdit } = await import('./browser-path-node-edit-check.mjs');
      await verifyBrowserPathNodeEdit({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    // CAP-BEZ: direct grouped adjustment Vector Mask editing through real Chrome file://.
    if (process.env.ZPE_ADJUSTMENT_MASK_DIRECT_BROWSER_ONLY === '1') {
      const { verifyBrowserAdjustmentMaskDirect } = await import('./browser-adjustment-mask-direct-check.mjs');
      await verifyBrowserAdjustmentMaskDirect({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    // CAP-BEZ: real Pen Saved Path boolean, Vector Mask and PSD/PSB UI round-trip.
    if (process.env.ZPE_PEN_BOOLEAN_BROWSER_ONLY === '1') {
      const { verifyBrowserPenBoolean } = await import('./browser-pen-boolean-check.mjs');
      await verifyBrowserPenBoolean({ client, evaluate, waitFor, assert });
      assertNoBrowserErrors(errors, stderrState);
      return;
    }

    // CAP-BEZ: genuine file:// pointer input, editable Shape, History and Undo/Redo.
    // The focused mode avoids rerunning unrelated long-running photo/Worker probes.
    if (process.env.ZPE_PEN_SMOOTH_BROWSER_ONLY === '1') {
      const fixture = await evaluate(client, `(() => {
        const layer = {
          id:'pen-smooth-shape',type:'shape',name:'Pen smooth E2E',shape:'path',
          x:0,y:0,width:200,height:200,scaleX:1,scaleY:1,rotation:0,
          pathClosed:false,fill:'transparent',stroke:'#ffffff',strokeWidth:2,
          visible:true,locked:false,opacity:1,blendMode:'source-over',
          pathPoints:[
            {x:20,y:20,kind:'corner',handleIn:null,handleOut:null},
            {x:80,y:60,kind:'corner',handleIn:null,handleOut:null},
            {x:140,y:30,kind:'corner',handleIn:null,handleOut:null},
          ],
        };
        const project = {version:1,name:'Pen smooth E2E',width:200,height:200,
          background:'transparent',selectedLayerId:layer.id,groups:[],layers:[layer]};
        const input=document.querySelector('#projectInput');
        const transfer=new DataTransfer();
        transfer.items.add(new File([JSON.stringify(project)],'pen-smooth.zpe',{type:'application/json'}));
        input.files=transfer.files;
        input.dispatchEvent(new Event('change',{bubbles:true}));
        return {layers:project.layers.length,points:layer.pathPoints.length};
      })()`);
      assert(fixture.layers === 1 && fixture.points === 3,
        'Pen smooth fixture should be a real editable Shape project', JSON.stringify(fixture));
      await waitFor('Pen smooth shape import', async () => evaluate(client,
        "Boolean(document.querySelector('.layer-row.selected')?.textContent.includes('Pen smooth E2E'))"));
      const coords = await evaluate(client, `(() => {
        document.querySelector('[data-tool="pen"]').click();
        const overlay=document.querySelector('#overlayCanvas');
        const r=overlay.getBoundingClientRect();
        return {x:r.left+80*r.width/200,y:r.top+60*r.height/200,
          width:overlay.width,rectWidth:r.width,visible:r.width>0&&r.height>0};
      })()`);
      assert(coords.visible && Number.isFinite(coords.x) && Number.isFinite(coords.y),
        'Pen overlay should be visible and have a usable anchor coordinate', JSON.stringify(coords));
      const penClick = async (modifiers) => {
        await client.send('Input.dispatchMouseEvent',{
          type:'mousePressed',x:coords.x,y:coords.y,button:'left',buttons:1,clickCount:1,modifiers,
        });
        await client.send('Input.dispatchMouseEvent',{
          type:'mouseReleased',x:coords.x,y:coords.y,button:'left',buttons:0,clickCount:1,modifiers,
        });
      };
      await penClick(9); // Chromium: Alt (1) | Shift (8)
      const historyState = () => evaluate(client, `(() => ({
        rows:[...document.querySelectorAll('#historyList .history-row')].map(row=>row.textContent),
        current:document.querySelector('#historyList .history-row.current')?.textContent||'',
        undoDisabled:document.querySelector('#undoBtn').disabled,
        redoDisabled:document.querySelector('#redoBtn').disabled,
        status:document.querySelector('#statusText')?.textContent||'',
      }))()`);
      await waitFor('Pen smooth History checkpoint', async () => {
        const state=await historyState();
        return state.rows.length===2 && state.current.includes('Сгладить Bézier-узел');
      });
      await penClick(9);
      const repeated=await historyState();
      assert(repeated.rows.length===2 && repeated.status.includes('уже сглажен'),
        'Repeated Alt+Shift-click should not add History', JSON.stringify(repeated));
      await evaluate(client, "document.querySelector('#undoBtn').click(); true");
      await waitFor('Pen smooth Undo', async () => {
        const state=await historyState();
        return state.rows.length===2 && !state.current.includes('Сгладить') && !state.redoDisabled;
      });
      await evaluate(client, "document.querySelector('#redoBtn').click(); true");
      await waitFor('Pen smooth Redo', async () => {
        const state=await historyState();
        return state.rows.length===2 && state.current.includes('Сгладить Bézier-узел');
      });
      // Capture the real .zpe download Blob at its transport boundary, without
      // changing the production serializer or the downloaded content.
      await evaluate(client, `(() => {
        const original=URL.createObjectURL;
        window.__penSmoothOriginalCreateUrl=original;
        URL.createObjectURL=function(blob) {
          window.__penSmoothSavedBlob=blob;
          return original.call(this,blob);
        };
        return true;
      })()`);
      await client.send('Input.dispatchKeyEvent',{
        type:'keyDown',key:'s',code:'KeyS',windowsVirtualKeyCode:83,modifiers:2,
      });
      await client.send('Input.dispatchKeyEvent',{
        type:'keyUp',key:'s',code:'KeyS',windowsVirtualKeyCode:83,modifiers:2,
      });
      const saved=await evaluate(client, `(async () => {
        URL.createObjectURL=window.__penSmoothOriginalCreateUrl;
        const blob=window.__penSmoothSavedBlob;
        if(!blob)return null;
        const project=JSON.parse(await blob.text());
        const points=project.layers.find(layer=>layer.id==='pen-smooth-shape')?.pathPoints;
        const node=points?.[1];
        return {filename:project.name,pointCount:points?.length,kind:node?.kind,
          handleIn:node?.handleIn,handleOut:node?.handleOut};
      })()`);
      assert(saved?.pointCount===3 && saved.kind==='smooth' &&
          Number.isFinite(saved.handleIn?.x) && Number.isFinite(saved.handleOut?.x),
        'The actual .zpe download must retain smooth handles',JSON.stringify(saved));
      await evaluate(client, `(() => {
        const input=document.querySelector('#projectInput'),transfer=new DataTransfer();
        transfer.items.add(new File([window.__penSmoothSavedBlob],'pen-smooth-reopened.zpe',
          {type:'application/json'}));
        input.files=transfer.files;
        const previous=window.confirm;
        window.confirm=()=>true;
        try{input.dispatchEvent(new Event('change',{bubbles:true}));}
        finally{window.confirm=previous;}
        return true;
      })()`);
      await waitFor('Pen smooth .zpe reopen', async () => {
        const state=await historyState();
        return state.rows.length===1 && state.current.includes('Открыть проект');
      });
      await penClick(9);
      const reopened=await historyState();
      assert(reopened.rows.length===1 && reopened.status.includes('уже сглажен'),
        'Reopened .zpe smooth node should be a no-op',JSON.stringify(reopened));
      await penClick(1); // Alt converts the reopened smooth anchor back to corner.
      await waitFor('Pen smooth reverse command', async () => {
        const state=await historyState();
        return state.rows.length===2 && state.current.includes('Преобразовать Bézier-узел');
      });
      assertNoBrowserErrors(errors, stderrState);
      console.log('CAP-BEZ Chromium file:// Alt+Shift smooth / Undo / Redo / .zpe save+reopen / Alt corner PASS');
      return;
    }

    // 003W/2b-2a: isolated genuine Chromium file:// run with a >2M-pixel
    // PSD16/PSB32 source. No production runtime instrumentation or mocks.
    if (process.env.ZPE_NEAR_CAP_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_NEAR_CAP_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_CANCEL_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_OWNER_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_CLOSE_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_REPLACE_BROWSER_ONLY === '1' ||
         process.env.ZPE_DENSE_IMPORT_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_FAILED_IMPORT_BROWSER_ONLY === '1' ||
        process.env.ZPE_DENSE_NATURAL_FAILED_IMPORT_BROWSER_ONLY === '1') {
      const fixtureKey=process.env.ZPE_NEAR_CAP_BROWSER_FORMAT==='PSD16'
        ?'rgb16nearcap'
        :process.env.ZPE_NEAR_CAP_BROWSER_FORMAT==='PSB32'
          ?'rgb32psbnearcap':null;
      if(!fixtureKey) throw new TypeError('003W/2b-2a: invalid near-cap browser format');
      const {verifyBrowserNearCapUi}=await import('./browser-near-cap-ui-smoke.mjs');
      const cpuTools=process.env.ZPE_OPERATION_CPU_OBSERVATION==='1'
        ?await import('./browser-linux-cpu-observation.mjs'):null;
      if(cpuTools){
        try{browserClient=await CdpClient.connect(browserWs);}
        catch{browserClient=null;}
      }
      if(process.env.ZPE_SAME_SESSION_RETENTION_CONTROL==='1' &&
          process.env.ZPE_SAME_SESSION_RETENTION!=='1')
        throw new TypeError('003T/4b observer control needs real retention measurements');
      if(process.env.ZPE_SAME_SESSION_RETENTION==='1' &&
          (process.env.ZPE_DENSE_CANCEL_BROWSER_ONLY!=='1' ||
           process.env.ZPE_OPERATION_CPU_OBSERVATION!=='1' ||
           process.env.ZPE_OPERATION_CPU_RSS_COVERAGE!=='1'))
        throw new TypeError('003T/4 requires dense cancellation and real CPU/RSS observation');
      const operationRssTools=cpuTools &&
        process.env.ZPE_OPERATION_CPU_RSS_COVERAGE==='1'
        ?await import('./browser-operation-cpu-rss-coverage.mjs'):null;
      const operationCpuCensus=cpuTools?async()=>{
        const unavailable=()=>{
          const cpu=cpuTools.unknownLinuxCpuCensus('cdp-unavailable');
          if(!operationRssTools)return cpu;
          return {cpu,rss:operationRssTools.unknownOperationRssCensus('cdp-unavailable')};
        };
        if(!browserClient)return unavailable();
        let info;
        try{info=await browserClient.send('SystemInfo.getProcessInfo');}
        catch{return unavailable();}
        if(!Array.isArray(info?.processInfo) || info.processInfo.length===0)
          return unavailable();
        const cpu=await cpuTools.collectLinuxCpuCensus(info.processInfo);
        if(!operationRssTools)return cpu;
        // One CDP membership list, two sequential non-atomic /proc reads.
        // Never infer a peak or Worker PID from a matching sample.
        const rss=await operationRssTools.collectOperationRssCensus(info.processInfo);
        return {cpu,rss};
      }:null;
      const nearCapResult=await verifyBrowserNearCapUi(client,{evaluate,waitFor,assert,fixtureKey,
        operationCpuCensus,
        dense:process.env.ZPE_DENSE_NEAR_CAP_BROWSER_ONLY === '1',
        cancelDense:process.env.ZPE_DENSE_CANCEL_BROWSER_ONLY === '1',
        switchDense:process.env.ZPE_DENSE_OWNER_BROWSER_ONLY === '1',
        closeDense:process.env.ZPE_DENSE_CLOSE_BROWSER_ONLY === '1',
        replaceDense:process.env.ZPE_DENSE_REPLACE_BROWSER_ONLY === '1',
         importDense:process.env.ZPE_DENSE_IMPORT_BROWSER_ONLY === '1',
        failedImportDense:process.env.ZPE_DENSE_FAILED_IMPORT_BROWSER_ONLY === '1',
        naturalFailedImportDense:process.env.ZPE_DENSE_NATURAL_FAILED_IMPORT_BROWSER_ONLY === '1'});
      if(process.env.ZPE_DENSE_FAILED_IMPORT_BROWSER_ONLY === '1' ||
         process.env.ZPE_DENSE_NATURAL_FAILED_IMPORT_BROWSER_ONLY === '1'){
        // A malformed file is expected to produce exactly one production
        // import-failure diagnostic. Any additional console errors still fail CI.
        assert(nearCapResult?.decodeFailed===true,
          '003W/2b-2h/2i must demonstrate a real PSD/PSB decode failure');
        const expected=errors.filter(error=>error.startsWith('console.error: PSD/PSB import failed'));
        assert(expected.length===1,'003W/2b-2h/2i exactly one expected import error',JSON.stringify(errors));
        errors.splice(errors.indexOf(expected[0]),1);
      }
      assertNoBrowserErrors(errors,stderrState);
      return;
    }

    // 002B/2a: a dedicated, fresh Chromium profile avoids contamination by
    // the heavy synthetic Worker/Undo/Redo memory stress scenarios below.
    if(process.env.ZPE_PHOTOCRAFT_BROWSER_ONLY==='1'){
      if(!process.env.ZPE_PHOTOCRAFT_BROWSER_DIR)
        throw new Error('002B/2a Photoshop corpus directory is required');
      const {verifyPhotoshopBrowserImport}=await import('./browser-photocraft-import.mjs');
      const cases=await verifyPhotoshopBrowserImport(client,{
        evaluate,waitFor,assert,sourceDir:process.env.ZPE_PHOTOCRAFT_BROWSER_DIR,
      });
      assert(cases.length===3,'002B/2a Photoshop corpus UI case count');
      assertNoBrowserErrors(errors,stderrState);
      console.log('002B/2a Photoshop Chromium file:// native parity passed');
      return;
    }

    // 037C genuine-photo opt-in, fresh Chromium profile per process. Baseline
    // remains baseline-only; the separate Worker/quality gate needs explicit opt-in.
    if (process.env.ZPE_REAL_PHOTO_BROWSER_DIR) {
      const {verifyGenuinePhotoUiImport}=await import('./browser-real-photo-ui-import.mjs');
      const options={
        evaluate,waitFor,assert,
        format:process.env.ZPE_REAL_PHOTO_BROWSER_FORMAT,
        runIndex:Number(process.env.ZPE_REAL_PHOTO_BROWSER_RUN),
        sourceDir:process.env.ZPE_REAL_PHOTO_BROWSER_DIR,
        artifactDir:process.env.ZPE_REAL_PHOTO_BROWSER_ARTIFACT_DIR,
      };
      const observe=process.env.ZPE_REAL_PHOTO_BROWSER_WORKER==='1';
      const verifySwitchFailure=process.env.ZPE_REAL_PHOTO_BROWSER_FAILURE==='1';
      const verifyMidKernel=process.env.ZPE_REAL_PHOTO_BROWSER_MID_KERNEL==='1';
      const verifyClose=process.env.ZPE_REAL_PHOTO_BROWSER_MID_KERNEL_CLOSE==='1';
      const verifyEscape=process.env.ZPE_REAL_PHOTO_BROWSER_MID_KERNEL_ESCAPE==='1';
      const verifyCompletedPreview=process.env.ZPE_REAL_PHOTO_BROWSER_COMPLETED_PREVIEW_ESCAPE==='1';
      const verifyPreviewSuccess=process.env.ZPE_REAL_PHOTO_BROWSER_COMPLETED_PREVIEW_SUCCESS==='1';
      const verifyCancelSuccessor=process.env.ZPE_REAL_PHOTO_BROWSER_CANCEL_SUCCESSOR==='1';
      const verifyMalformedAlpha=process.env.ZPE_REAL_PHOTO_BROWSER_MALFORMED_ALPHA==='1';
      const verifyMalformedCounter=process.env.ZPE_REAL_PHOTO_BROWSER_MALFORMED_COUNTER==='1';
      const malformedExtra=process.env.ZPE_REAL_PHOTO_BROWSER_MALFORMED_EXTRA||'';
      const verifyMemoryCap=process.env.ZPE_REAL_PHOTO_BROWSER_MEMORY_CAP==='1';
      if(malformedExtra && !['outside','nonfinite-nan','nonfinite-infinity'].includes(malformedExtra))
        throw new Error('037C-3b-3/2b-2 invalid malformed extra kind');
      if(Number(observe)+Number(verifySwitchFailure)+Number(verifyMidKernel)+Number(verifyClose)+Number(verifyEscape)+Number(verifyCompletedPreview)+Number(verifyPreviewSuccess)+Number(verifyCancelSuccessor)+Number(verifyMalformedAlpha)+Number(verifyMalformedCounter)+Number(Boolean(malformedExtra))+Number(verifyMemoryCap)>1)
        throw new Error('037C-3b real photo modes require independent Chromium sessions');
      let photoSampler=null,photoReport=null,photoWorker=null;
      if(observe){
        browserClient=await CdpClient.connect(browserWs);
        photoSampler=createBrowserRendererHeapSampler(client,{processClient:browserClient});
        await photoSampler.start();
      }
      try{
        const baseline=await verifyGenuinePhotoUiImport(client,options);
        if(verifySwitchFailure || verifyMidKernel || verifyClose || verifyEscape || verifyCompletedPreview || verifyPreviewSuccess || verifyCancelSuccessor || verifyMalformedAlpha || verifyMalformedCounter || malformedExtra){
          const {verifyGenuinePhotoUiSwitchFailure}=await import('./browser-real-photo-switch-failure.mjs');
          const errorsBeforeExpectedFailure=errors.length;
          await verifyGenuinePhotoUiSwitchFailure(client,{...options,baseline,
            midKernel:verifyMidKernel||verifyClose||verifyEscape,closeDocument:verifyClose,
            escapeCancel:verifyEscape,completedPreviewEscape:verifyCompletedPreview,
            completedPreviewSuccess:verifyPreviewSuccess,cancelFirstSuccessor:verifyCancelSuccessor,
            malformedReply:verifyMalformedAlpha||verifyMalformedCounter||Boolean(malformedExtra),
            malformedKind:malformedExtra||(verifyMalformedCounter?'counter':'alpha')});
          if(verifyMalformedAlpha||verifyMalformedCounter||malformedExtra){
            // Allow exactly the expected caught TypeError, and only after the UI
            // failure status/native byte parity has been checked independently.
            const reported=errors.slice(errorsBeforeExpectedFailure);
            if(reported.length!==1 ||
              !/^console\.error: TypeError: Tiled inpaint: invalid Worker result(?:\n|$)/.test(reported[0]))
              fail('037C-3b-3/2a unexpected browser errors',reported.join('\n'));
            errors.splice(errorsBeforeExpectedFailure,1);
          }
        }
        if(verifyMemoryCap){
          const {verifyGenuinePhotoUiMemoryCap}=await import('./browser-real-photo-switch-failure.mjs');
          await verifyGenuinePhotoUiMemoryCap(client,{...options,baseline});
        }
        if(observe){
          await photoSampler.snapshot('after-import');
          const {verifyGenuinePhotoUiWorker}=await import('./browser-real-photo-ui-worker.mjs');
          photoWorker=await verifyGenuinePhotoUiWorker(client,{...options,baseline,
            onStage:phase=>photoSampler.snapshot(phase)});
        }
      }finally{
        if(photoSampler)photoReport=await photoSampler.stop();
      }
      if(photoWorker){
        const {writeRealPhotoMemoryObservation}=await import('./browser-real-photo-memory-evidence.mjs');
        const observation=await writeRealPhotoMemoryObservation({
          report:photoReport,worker:photoWorker,artifactDir:options.artifactDir});
        console.log('037C-3a genuine photo memory observation:',JSON.stringify(observation));
      }
      assertNoBrowserErrors(errors,stderrState);
      return;
    }

    const blobWorkerProbe = await evaluate(client, `(async () => {
      if (typeof Worker !== 'function' || typeof Blob !== 'function' || typeof URL?.createObjectURL !== 'function') {
        return { supported:false, ok:false, error:'Worker/Blob API unavailable' };
      }
      const url=URL.createObjectURL(new Blob(['self.onmessage=e=>self.postMessage(e.data+1)'],{type:'text/javascript'}));
      try {
        const value=await new Promise((resolve,reject)=>{
          const worker=new Worker(url);
          const timer=setTimeout(()=>{worker.terminate();reject(new Error('blob worker timeout'));},3000);
          worker.onmessage=e=>{clearTimeout(timer);worker.terminate();resolve(e.data);};
          worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(new Error(e.message||'blob worker error'));};
          worker.postMessage(41);
        });
        return { supported:true, ok:value===42, value };
      } catch (error) {
        return { supported:true, ok:false, error:String(error && (error.stack || error.message) || error) };
      } finally {
        URL.revokeObjectURL(url);
      }
    })()`);
    assert(blobWorkerProbe.supported && blobWorkerProbe.ok, 'Blob Worker must work from the real file:// editor', JSON.stringify(blobWorkerProbe));

    // Stage 003: verify real detached tiled compute, not only a trivial Blob
    // Worker. The supplier is a classic file:// script; the Worker itself has
    // no file:// imports, dynamic fetch or module loader dependency.
    const tiledWorkerProbe = await evaluate(client, `(async () => {
      let worker=null, url=null;
      try {
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          const timer=setTimeout(()=>reject(new Error('Worker supplier script timed out')),5000);
          script.onload=()=>{clearTimeout(timer);resolve();};
          script.onerror=()=>{clearTimeout(timer);reject(new Error('Worker supplier script failed to load'));};
          script.src=new URL('./src/core/tiled-inpaint-worker-source.js',document.baseURI).href;
          document.head.append(script);
        });
        const code=globalThis.__zpeTiledInpaintWorkerSource;
        if(typeof code!=='string'||code.length<10000)throw new Error('Missing classic Worker source');
        const w=8,h=8,raw=new Uint8Array(w*h*4);
        for(let i=0;i<w*h;i++)raw.set([20,40,60,255],i*4);
        raw.set([250,0,0,255],(4*w+4)*4);
        const dataUrl='data:application/x-zeter-pixel-buffer-tile;base64,'+btoa(String.fromCharCode(...raw));
        const source={
          kind:'zpe-pixel-buffer-source-v2',width:w,height:h,model:'rgb',
          channels:4,bitsPerChannel:8,colorSpace:'srgb',alphaMode:'straight',
          profileName:'',rawBytes:raw.byteLength,tileSize:w,
          tiles:[{x:0,y:0,width:w,height:h,rawBytes:raw.byteLength,dataUrl}],
        };
        url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        worker=new Worker(url);
        const reply=await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('Tiled Worker compute timed out')),6000);
          worker.onmessage=event=>{
            if(event.data?.ready===true){
              worker.postMessage({id:17,source,selectedIndices:Uint32Array.of(4*w+4),halo:2,maxLayerPixels:128});
              return;
            }
            if(event.data?.id!==17)return;
            clearTimeout(timer);
            resolve(event.data);
          };
          worker.onerror=event=>{clearTimeout(timer);reject(new Error(event.message||'Tiled Worker startup error'));};
          worker.onmessageerror=()=>{clearTimeout(timer);reject(new Error('Tiled Worker messageerror'));};
        });
        return {ok:reply.ok===true&&reply.result?.filled===1&&reply.result?.changedTiles===1
          &&reply.result?.source?.tiles?.[0]?.dataUrl!==dataUrl,
          filled:reply.result?.filled,changedTiles:reply.result?.changedTiles,
          error:reply.error};
      }catch(error){
        return {ok:false,error:String(error?.message||error)};
      }finally{
        worker?.terminate();
        if(url)URL.revokeObjectURL(url);
      }
    })()`);
    assert(tiledWorkerProbe.ok, 'Real CMYK/RGB tiled compute must work inside file:// Blob Worker', JSON.stringify(tiledWorkerProbe));



    // Stage 003: exercise the *production* lazy file:// browser controller,
    // rather than manually constructing the worker as in the protocol probe.
    // Module bodies are evaluated in an isolated browser scope: the canonical
    // app.bundle.js must remain unmodified and the real source files are used.
    const browserWorkerModuleText = await Promise.all([
      readFile(path.join(ROOT, 'src/core/tiled-inpaint-worker-client.js'), 'utf8'),
      readFile(path.join(ROOT, 'src/core/tiled-inpaint-browser-worker.js'), 'utf8'),
    ]);
    const browserWorkerModules = browserWorkerModuleText.map((source, index) => (
      (index === 1 ? source.replace(/^import[^\n]*\n/m, '') : source)
        .replace(/^export /gm, '')
    )).join('\n');

    async function browserWorkerControllerProbe() {
      const initialSupplier = globalThis.__zpeTiledInpaintWorkerSource;
      // Force the actual async <script> loading branch, even though the
      // independent protocol probe already loaded a supplier earlier.
      delete globalThis.__zpeTiledInpaintWorkerSource;
      let created = 0;
      let terminated = 0;
      class ObservedWorker extends Worker {
        constructor(url) { super(url); created += 1; }
        terminate() { terminated += 1; return super.terminate(); }
      }
      const controller = createBrowserTiledInpaintWorkerController({
        WorkerType:ObservedWorker, loadTimeoutMs:5000,
      });
      try {
        const width = 8, height = 8;
        const raw = new Uint8Array(width * height * 4);
        for (let offset = 0; offset < raw.length; offset += 4) raw.set([20, 40, 60, 255], offset);
        const selectedIndex = 4 * width + 4;
        raw.set([250, 0, 0, 255], selectedIndex * 4);
        const dataUrl = 'data:application/x-zeter-pixel-buffer-tile;base64,' + btoa(String.fromCharCode(...raw));
        const source = {
          kind:'zpe-pixel-buffer-source-v2', width, height, model:'rgb',
          channels:4, bitsPerChannel:8, colorSpace:'srgb', alphaMode:'straight',
          profileName:'', rawBytes:raw.byteLength, tileSize:width,
          tiles:[{x:0,y:0,width,height,rawBytes:raw.byteLength,dataUrl}],
        };
        const original = JSON.stringify(source);
        const job = {source,selectedIndices:Uint32Array.of(selectedIndex),halo:2,maxLayerPixels:128};
        const start = performance.now();
        const first = await controller.run(job);
        const elapsedMs = performance.now() - start;
        // Supplier bootstrap now crosses a Promise.race. Drain bounded
        // microtasks until the second Worker is constructed, then cancel it
        // *before* browser ready/reply events can run in the next task.
        const pending = controller.run(job);
        for (let attempt = 0; attempt < 16 && created < 2; attempt += 1) {
          await Promise.resolve();
        }
        const stopped = controller.cancel();
        const cancelled = await pending;
        const third = await controller.run(job);
        return {
          initialSupplierWasPresent:typeof initialSupplier === 'string',
          loaded:typeof globalThis.__zpeTiledInpaintWorkerSource === 'string',
          firstFilled:first.filled, firstChangedTiles:first.changedTiles,
          firstSourceChanged:first.source?.tiles?.[0]?.dataUrl !== dataUrl,
          thirdFilled:third.filled, cancelled:cancelled?.cancelled === true,
          stopped, created, terminated, originalUnchanged:JSON.stringify(source) === original,
          elapsedMs,
        };
      } finally {
        controller.cancel();
        if (initialSupplier) globalThis.__zpeTiledInpaintWorkerSource = initialSupplier;
      }
    }
    const browserControllerResult = await evaluate(client, '(async () => {\n' +
      browserWorkerModules + '\nreturn (' + browserWorkerControllerProbe.toString() + ')();\n})()');
    assert(browserControllerResult.initialSupplierWasPresent && browserControllerResult.loaded,
      'file:// adapter must load the generated supplier again', JSON.stringify(browserControllerResult));
    assert(browserControllerResult.firstFilled === 1 && browserControllerResult.firstChangedTiles === 1 &&
      browserControllerResult.firstSourceChanged && browserControllerResult.thirdFilled === 1 &&
      browserControllerResult.originalUnchanged, 'Production browser Worker adapter must compute without mutating donors',
      JSON.stringify(browserControllerResult));
    assert(browserControllerResult.stopped && browserControllerResult.cancelled &&
      browserControllerResult.created === 3 && browserControllerResult.terminated === 3,
      'Production adapter must terminate a cancelled Worker and recover on the next job',
      JSON.stringify(browserControllerResult));
    console.log('Stage 003 browser Worker controller probe:', JSON.stringify(browserControllerResult));

    // 010B: unlike the delayed-reply PSB32 cancellation, this proves that
    // Chrome terminates a Worker AFTER a real native kernel pixel write and
    // BEFORE the CPU-bound kernel can finish. Only the isolated test Blob
    // contains instrumentation; the production supplier stays unchanged.
    const midKernel = await verifyBrowserMidKernelCancellation(client, {
      evaluate, moduleSource:browserWorkerModules,
    });
    assert(midKernel.ok && midKernel.protocol === 'file:' &&
      midKernel.probes === 2 && midKernel.created === 3 &&
      midKernel.terminated === 3 && midKernel.replies === 1 &&
      midKernel.directCancelled && midKernel.staleOwnerCancelled &&
      midKernel.sourceImmutable && midKernel.successorFilled === 1,
      'Stage 003 Chromium in-kernel Worker cancellation must be atomic',
      JSON.stringify(midKernel));
    console.log('Stage 003 Chromium real mid-kernel cancellation:', JSON.stringify(midKernel));

    const initial = await evaluate(client, `(() => ({
      title: document.title,
      rows: document.querySelectorAll('.layer-row').length,
      controls: ${editControlStateExpression}
    }))()`);
    assert(initial.title.includes('ZeTer Photo Editor'), 'Unexpected document title', JSON.stringify(initial));
    assert(initial.rows === 0, 'Fresh profile should start without layer rows', JSON.stringify(initial));
    assert(Object.values(initial.controls).every(value => value === true), 'Layer edit controls must be disabled when no layer is selected', JSON.stringify(initial.controls));

    const learningInitial = await evaluate(client, `(() => {
      localStorage.removeItem('zeter-photo-editor.learning-center.v1');
      const help=document.querySelector('.menu-button[data-menu="help"]');
      help?.click();
      const item=[...document.querySelectorAll('#menuPopover .menu-item')].find(button=>button.querySelector('span')?.textContent==='Центр обучения');
      item?.click();
      const modal=document.querySelector('.learning-center-modal');
      return {
        title:modal?.getAttribute('aria-label')||'',
        lessons:modal?.querySelectorAll('[data-learning-lesson-id]').length||0,
        progress:modal?.querySelector('[data-learning-progress-text]')?.textContent||'',
        practice:modal?.querySelector('[data-learning-practice-progress]')?.textContent||'',
        quizzes:modal?.querySelector('[data-learning-quiz-progress]')?.textContent||'',
        practiceSteps:modal?.querySelectorAll('[data-learning-checklist="practice"]').length||0,
        quizQuestions:modal?.querySelectorAll('[data-learning-quiz-question]').length||0,
        completeDisabled:Boolean(modal?.querySelector('[data-learning-action="toggle-complete"]')?.disabled),
        focused:document.activeElement?.dataset?.learningAction||'',
      };
    })()`);
    assert(learningInitial.title === 'Центр обучения', 'Learning Center must open from Help', JSON.stringify(learningInitial));
    assert(learningInitial.lessons === 10, 'Learning Center must expose the full 10-lesson curriculum', JSON.stringify(learningInitial));
    assert(learningInitial.progress.includes('0 / 10'), 'Fresh Learning Center progress must start at zero', JSON.stringify(learningInitial));
    assert(learningInitial.practice.startsWith('0/'), 'Fresh Learning Center practice evidence must start at zero', JSON.stringify(learningInitial));
    assert(learningInitial.quizzes === '0/10', 'Fresh Learning Center quiz evidence must start at zero', JSON.stringify(learningInitial));
    assert(learningInitial.practiceSteps === 4 && learningInitial.quizQuestions === 2, 'First lesson must expose real practice and a knowledge check', JSON.stringify(learningInitial));
    assert(learningInitial.completeDisabled, 'Lesson credit must be gated until practice, mastery and quiz are complete', JSON.stringify(learningInitial));
    assert(learningInitial.focused === 'continue', 'Learning Center should focus its primary continue action', JSON.stringify(learningInitial));

    const learningMastered = await evaluate(client, `(() => {
      for(let index=0;index<4;index+=1){
        const input=document.querySelector('[data-learning-checklist="practice"][data-learning-index="'+index+'"]');
        if(!input)return {error:'practice-'+index};
        input.click();
      }
      for(let index=0;index<3;index+=1){
        const input=document.querySelector('[data-learning-checklist="mastery"][data-learning-index="'+index+'"]');
        if(!input)return {error:'mastery-'+index};
        input.click();
      }
      const q0=document.querySelector('[data-learning-quiz-question="0"] input[data-learning-answer-index="1"]');
      const q1=document.querySelector('[data-learning-quiz-question="1"] input[data-learning-answer-index="0"]');
      if(!q0||!q1)return {error:'quiz-options'};
      q0.click();
      q1.click();
      document.querySelector('[data-learning-action="check-quiz"]')?.click();
      const completion=document.querySelector('[data-learning-action="toggle-complete"]');
      const readyDisabled=Boolean(completion?.disabled);
      const quizPassed=Boolean(document.querySelector('.learning-quiz-passed'));
      completion?.click();
      const modal=document.querySelector('.learning-center-modal');
      return {
        readyDisabled,
        quizPassed,
        progress:modal?.querySelector('[data-learning-progress-text]')?.textContent||'',
        practice:modal?.querySelector('[data-learning-practice-progress]')?.textContent||'',
        quizzes:modal?.querySelector('[data-learning-quiz-progress]')?.textContent||'',
        stored:JSON.parse(localStorage.getItem('zeter-photo-editor.learning-center.v1')||'null'),
      };
    })()`);
    assert(!learningMastered.error, 'Learning Center mastery scenario must reach every checkpoint', JSON.stringify(learningMastered));
    assert(!learningMastered.readyDisabled && learningMastered.quizPassed, 'Practice + mastery + correct knowledge check must unlock lesson credit', JSON.stringify(learningMastered));
    assert(learningMastered.progress.includes('1 / 10'), 'Mastering a lesson must update Learning Center progress', JSON.stringify(learningMastered));
    assert(learningMastered.practice.startsWith('4/'), 'Hands-on practice evidence must be persisted', JSON.stringify(learningMastered));
    assert(learningMastered.quizzes === '1/10', 'Knowledge-check pass must be persisted', JSON.stringify(learningMastered));
    assert(learningMastered.stored?.version === 2, 'Learning Center must persist the v2 evidence schema', JSON.stringify(learningMastered));
    assert(learningMastered.stored?.completed?.includes('start'), 'Learning Center completion must persist locally', JSON.stringify(learningMastered));
    assert(learningMastered.stored?.practice?.start?.length === 4, 'Learning Center practice checklist must persist locally', JSON.stringify(learningMastered));
    assert(learningMastered.stored?.mastery?.start?.length === 3, 'Learning Center mastery checklist must persist locally', JSON.stringify(learningMastered));
    assert(learningMastered.stored?.quizPassed?.includes('start'), 'Learning Center quiz pass must persist locally', JSON.stringify(learningMastered));

    const learningRestored = await evaluate(client, `(() => {
      document.querySelector('.learning-center-modal [data-close]')?.click();
      const help=document.querySelector('.menu-button[data-menu="help"]');
      help?.click();
      const item=[...document.querySelectorAll('#menuPopover .menu-item')].find(button=>button.querySelector('span')?.textContent==='Центр обучения');
      item?.click();
      const modal=document.querySelector('.learning-center-modal');
      const progress=modal?.querySelector('[data-learning-progress-text]')?.textContent||'';
      const quizzes=modal?.querySelector('[data-learning-quiz-progress]')?.textContent||'';
      const firstLessonComplete=Boolean(modal?.querySelector('[data-learning-lesson-id="start"]')?.classList.contains('is-complete'));
      modal?.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      const focusReturned=document.activeElement===help;
      localStorage.removeItem('zeter-photo-editor.learning-center.v1');
      return {progress,quizzes,firstLessonComplete,closed:!document.querySelector('.learning-center-modal'),focusReturned};
    })()`);
    assert(learningRestored.progress.includes('1 / 10'), 'Learning Center progress must survive close/reopen', JSON.stringify(learningRestored));
    assert(learningRestored.quizzes === '1/10' && learningRestored.firstLessonComplete, 'Learning evidence must survive close/reopen', JSON.stringify(learningRestored));
    assert(learningRestored.closed, 'Escape must close the Learning Center', JSON.stringify(learningRestored));
    assert(learningRestored.focusReturned, 'Closing Learning Center must restore focus to Help', JSON.stringify(learningRestored));
    assertNoBrowserErrors(errors, stderrState);
    await client.send('Emulation.setDeviceMetricsOverride', { width:1280, height:900, deviceScaleFactor:1, mobile:false });
    await waitFor('desktop two-column toolbar', async () => evaluate(client, `getComputedStyle(document.querySelector('.toolbar')).gridTemplateColumns.trim().split(/\\s+/).length === 2`));
    const toolbarBefore = await evaluate(client, `[...document.querySelectorAll('.toolbar .tool')].map(button => button.dataset.tool)`);
    assert(toolbarBefore.length > 3, 'Toolbar must expose draggable tools', JSON.stringify(toolbarBefore));
    const dragResult = await evaluate(client, `(() => {
      const toolbar=document.querySelector('.toolbar');
      const tools=[...toolbar.querySelectorAll('.tool')];
      const source=tools.at(-1);
      const first=tools[0].getBoundingClientRect();
      const second=tools[1].getBoundingClientRect();
      const gapWidth=Math.max(0,second.left-first.right);
      const gapX=first.right+gapWidth*0.75;
      const gapY=first.top+first.height/2;
      const dt=new DataTransfer();
      source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt,clientX:source.getBoundingClientRect().left+4,clientY:source.getBoundingClientRect().top+4}));
      toolbar.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:dt,clientX:gapX,clientY:gapY}));
      toolbar.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt,clientX:gapX,clientY:gapY}));
      source.dispatchEvent(new DragEvent('dragend',{bubbles:true,cancelable:true,dataTransfer:dt,clientX:gapX,clientY:gapY}));
      return {
        gapWidth,
        source:source.dataset.tool,
        order:[...toolbar.querySelectorAll('.tool')].map(button=>button.dataset.tool),
        saved:JSON.parse(localStorage.getItem('zeter-photo-editor.tool-order.v1')||'null'),
      };
    })()`);
    const expectedDraggedOrder = [toolbarBefore[0], toolbarBefore.at(-1), ...toolbarBefore.slice(1, -1)];
    assert(dragResult.gapWidth > 0, 'Desktop toolbar regression requires a measurable gap between grid cells', JSON.stringify(dragResult));
    assert(JSON.stringify(dragResult.order) === JSON.stringify(expectedDraggedOrder), 'Dropping into a toolbar gap must place the tool in that exact grid slot', JSON.stringify({toolbarBefore,dragResult,expectedDraggedOrder}));
    assert(JSON.stringify(dragResult.saved) === JSON.stringify(expectedDraggedOrder), 'Drag/drop toolbar order must persist immediately', JSON.stringify(dragResult));
    await evaluate(client, `document.documentElement.dataset.appReady='reloading'; location.reload(); true`);
    await waitFor('persisted dragged toolbar order after reload', async () => evaluate(client, `document.documentElement?.dataset.appReady === 'true'
      && JSON.stringify([...document.querySelectorAll('.toolbar .tool')].map(button => button.dataset.tool)) === ${JSON.stringify(JSON.stringify(expectedDraggedOrder))}`));
    assertNoBrowserErrors(errors, stderrState);

    const layoutState = await evaluate(client, `(() => {
      const panel=document.querySelector('[data-panel-id="history"]');
      const toggle=panel?.querySelector(':scope > header .panel-toggle');
      toggle?.click();
      const stored=JSON.parse(localStorage.getItem('zeter-photo-editor.ui-collapse.v1')||'{}');
      return { collapsed:Boolean(panel?.classList.contains('is-collapsed')), expanded:toggle?.getAttribute('aria-expanded'), stored:stored.panels||[] };
    })()`);
    assert(layoutState.collapsed && layoutState.expanded === 'false', 'Sidebar panel collapse must update DOM and aria-expanded', JSON.stringify(layoutState));
    assert(layoutState.stored.includes('history'), 'Sidebar panel collapse must persist in localStorage', JSON.stringify(layoutState));
    await evaluate(client, `document.documentElement.dataset.appReady='reloading'; location.reload(); true`);
    await waitFor('persisted collapsed panel after reload', async () => evaluate(client, `document.documentElement?.dataset.appReady === 'true' && document.querySelector('[data-panel-id="history"]')?.classList.contains('is-collapsed')`));
    await evaluate(client, `document.querySelector('[data-panel-id="history"] .panel-toggle')?.click(); true`);
    const canvasMode = await evaluate(client, `(() => {
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',code:'Tab',bubbles:true,cancelable:true}));
      return { hidden:document.querySelector('.workspace')?.classList.contains('panels-hidden'), toolbarHidden:document.querySelector('.toolbar')?.getAttribute('aria-hidden'), rightHidden:document.querySelector('.right-panel')?.getAttribute('aria-hidden') };
    })()`);
    assert(canvasMode.hidden && canvasMode.toolbarHidden === 'true' && canvasMode.rightHidden === 'true', 'Canvas mode must hide both editor chrome panels', JSON.stringify(canvasMode));
    await evaluate(client, `window.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',code:'Tab',bubbles:true,cancelable:true})); true`);
    await waitFor('canvas mode restores panels', async () => evaluate(client, `!document.querySelector('.workspace')?.classList.contains('panels-hidden')`));
    assertNoBrowserErrors(errors, stderrState);

    await evaluate(client, `document.querySelector('#addRasterBtn').click(); true`);
    await waitFor('new raster layer', async () => evaluate(client, `document.querySelectorAll('.layer-row').length === 1 && Boolean(document.querySelector('.layer-row.selected'))`));

    const unlocked = await evaluate(client, editControlStateExpression);
    assert(Object.values(unlocked).every(value => value === false), 'Editable layer controls must be enabled for an unlocked selected layer', JSON.stringify(unlocked));

    await evaluate(client, `document.querySelector('.layer-row.selected .layer-lock').click(); true`);
    await waitFor('locked layer controls', async () => evaluate(client, `Object.values(${editControlStateExpression}).every(Boolean)`));

    const lockedMenu = await evaluate(client, layerMenuStateExpression);
    assert(lockedMenu['Переименовать слой'] === true, 'Rename menu item must be disabled for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Дублировать слой'] === true, 'Duplicate menu item must be disabled for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Удалить слой'] === true, 'Delete menu item must be disabled for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Поднять слой'] === true, 'Move-up menu item must be disabled for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Опустить слой'] === true, 'Move-down menu item must be disabled for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Показать / скрыть слой'] === false, 'Visibility must remain available for a locked layer', JSON.stringify(lockedMenu));
    assert(lockedMenu['Заблокировать / разблокировать'] === false, 'Own lock toggle must remain available for a directly locked layer', JSON.stringify(lockedMenu));

    await evaluate(client, `document.querySelector('.menu-button[data-menu="layer"]').click(); document.querySelector('.layer-row.selected .layer-lock').click(); true`);
    await waitFor('unlocked layer controls', async () => evaluate(client, `Object.values(${editControlStateExpression}).every(value => value === false)`));

    const finalState = await evaluate(client, `(() => ({
      lockLabel: document.querySelector('.layer-row.selected .layer-lock')?.getAttribute('aria-label'),
      controls: ${editControlStateExpression}
    }))()`);
    assert(finalState.lockLabel === 'Заблокировать', 'Layer lock button should return to unlocked state', JSON.stringify(finalState));
    assertNoBrowserErrors(errors, stderrState);

    // Exercise the new tool through real mouse input on a known-color raster.
    const removalPoint = await evaluate(client, `(() => {
      const c=document.querySelector('#editorCanvas');
      return {px:Math.floor(c.width/2),py:Math.floor(c.height/2)};
    })()`);
    const removalPixelExpression = `Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(${removalPoint.px},${removalPoint.py},1,1).data)`;
    const mouse = async (type,dx=0,dy=0,buttons=type==='mousePressed'?1:0) => {
      // Toolbar and Properties change the canvas layout between gestures.
      // Re-resolve the DOM pixel into current client coordinates for EVERY event.
      const position=await evaluate(client, `(() => {
        const canvas=document.querySelector('#overlayCanvas'),r=canvas.getBoundingClientRect();
        return {x:r.left+(${removalPoint.px+0.5+dx}/canvas.width)*r.width,
                y:r.top+(${removalPoint.py+0.5+dy}/canvas.height)*r.height};
      })()`);
      return client.send('Input.dispatchMouseEvent',{
        type,x:position.x,y:position.y,
        button:type==='mouseMoved'&&buttons===0?'none':'left',
        buttons,clickCount:type==='mouseMoved'?0:1,
      });
    };
    await evaluate(client, `document.querySelector('#primaryColor').value='#285078'; document.querySelector('[data-tool="fill"]').click(); true`);
    await mouse('mousePressed'); await mouse('mouseReleased');
    // The pixel preview may render before the previous raster command has released
    // its persistence lease. A brush gesture begun during that lease is blocked.
    await waitFor('solid raster fill committed', async () => evaluate(client, `${removalPixelExpression}.join(',')==='40,80,120,255' && document.querySelector('#statusText')?.textContent?.startsWith('Заливка:')`));
    await waitFor('fill pointer capture released', async () => evaluate(client, `!document.querySelector('#overlayCanvas').hasPointerCapture(1)`));
    await evaluate(client, `document.querySelector('#primaryColor').value='#ed2828'; document.querySelector('#brushSize').value='24'; document.querySelector('[data-tool="brush"]').click(); true`);
    // A real user moves the pointer back to the canvas after choosing a tool.
    await mouse('mouseMoved',10,0,0);
    await mouse('mouseMoved',0,0,0);
    await mouse('mousePressed');
    // Exercise an actual held brush stroke, not only the initial pointer-down dab.
    await mouse('mouseMoved',2,0,1);
    await waitFor('red object brush preview', async () => evaluate(client, `${removalPixelExpression}.join(',')==='237,40,40,255'`));
    await mouse('mouseReleased');
    await waitFor('object stroke committed', async () => evaluate(client, `document.querySelector('#statusText').textContent==='Готово'`));
    if(process.env.ZPE_BRUSH_BROWSER_ONLY==='1'){
      console.log('Browser isolated fill → brush pointer lifecycle passed:',browserExecutable);
      return; // The existing finally block still closes Chromium/profile.
    }
    await evaluate(client, `document.querySelector('#brushSize').value='48'; document.querySelector('[data-tool="remove-object"]').click(); true`);
    assert(await evaluate(client, `document.querySelector('#removeObjectApply').hidden`), 'Removal action stays hidden before a mask is painted');
    await mouse('mousePressed'); await mouse('mouseReleased');
    await waitFor('removal action above brush', async () => evaluate(client, `!document.querySelector('#removeObjectApply').hidden && !document.querySelector('#removeObjectApply').disabled`));
    assert(await evaluate(client, `${removalPixelExpression}.join(',')==='237,40,40,255'`), 'Painting the mask must not change source pixels');
    await evaluate(client, `document.querySelector('#removeObjectApply').click(); true`);
    await waitFor('model installation guidance', async () => evaluate(client, `document.querySelector('#editorSettings').open && document.querySelector('#modelStatus').textContent.includes('Не установлена')`));
    assert(await evaluate(client, `${removalPixelExpression}.join(',')==='237,40,40,255'`), 'Missing model must preserve the source');
    assert(await evaluate(client, `document.querySelector('#modelInstall').textContent==='Установить нейросеть' && !document.querySelector('#modelInstall').disabled`), 'Settings explains and offers explicit model installation');
    await evaluate(client, `document.querySelector('#settingsClose').click(); document.querySelector('#removeObjectReset').click(); true`);
    assert(await evaluate(client, `document.querySelector('#removeObjectApply').hidden`), 'Reset removes only the mask');
    assertNoBrowserErrors(errors, stderrState);

    // Stage 003: exercise the ACTUAL editor UI command on a 16-bit tiled .zpe
    // document. Earlier probes cover direct Worker/controller APIs; this guards
    // the menu -> frozen selection -> Worker -> native layer -> History wiring.
    browserClient = await CdpClient.connect(browserWs);
    const stage003HeapSampler = createBrowserRendererHeapSampler(client, { processClient:browserClient });
    await stage003HeapSampler.start();
    const stage003ImportStartedMs = Date.now();
    const stage003Fixture = await evaluate(client, "(() => {\n  const width=8,height=8,tileSize=4,channels=4;\n  const canvas=document.createElement('canvas');\n  canvas.width=width;canvas.height=height;\n  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);\n  for(let y=0;y<height;y++)for(let x=0;x<width;x++){\n    const defect=(x===3||x===4)&&(y===3||y===4);\n    image.data.set(defect?[234,0,0,255]:[20,40,60,255],(y*width+x)*4);\n  }\n  ctx.putImageData(image,0,0);\n  const tiles=[];\n  for(let y=0;y<height;y+=tileSize)for(let x=0;x<width;x+=tileSize){\n    const bytes=new Uint8Array(tileSize*tileSize*channels*2);\n    const view=new DataView(bytes.buffer);\n    for(let dy=0;dy<tileSize;dy++)for(let dx=0;dx<tileSize;dx++){\n      const defect=(x+dx===3||x+dx===4)&&(y+dy===3||y+dy===4);\n      const values=defect?[60000,0,0,65535]:[5140,10280,15420,65535];\n      for(let ch=0;ch<channels;ch++)view.setUint16(((dy*tileSize+dx)*channels+ch)*2,values[ch],true);\n    }\n    tiles.push({x,y,width:tileSize,height:tileSize,rawBytes:bytes.length,\n      dataUrl:'data:application/x-zeter-pixel-buffer-tile;base64,'+btoa(String.fromCharCode(...bytes))});\n  }\n  const source={kind:'zpe-pixel-buffer-source-v2',width,height,model:'rgb',channels,\n    bitsPerChannel:16,colorSpace:'srgb',alphaMode:'straight',profileName:'',tileSize,\n    rawBytes:width*height*channels*2,tiles};\n  const layer={id:'stage003-ui-layer',type:'raster',name:'Tiled 16-bit UI',\n    x:0,y:0,width,height,scaleX:1,scaleY:1,rotation:0,visible:true,locked:false,\n    opacity:1,blendMode:'source-over',dataUrl:canvas.toDataURL('image/png'),highDepthSource:source};\n  const project={version:1,name:'Stage003 browser UI fixture',width,height,\n    background:'transparent',selectedLayerId:layer.id,groups:[],layers:[layer]};\n  const input=document.querySelector('#projectInput'),transfer=new DataTransfer();\n  transfer.items.add(new File([JSON.stringify(project)],'stage003-ui.zpe',{type:'application/json'}));\n  const fileName=transfer.files[0].name;\n  input.files=transfer.files;\n  const oldConfirm=window.confirm;\n  window.confirm=()=>true;\n  try {input.dispatchEvent(new Event('change',{bubbles:true}));}\n  finally {window.confirm=oldConfirm;}\n  return {fileName,sourceBytes:source.rawBytes,tiles:tiles.length};\n})()");
    assert(stage003Fixture.sourceBytes === 512 && stage003Fixture.tiles === 4,
      'Stage 003 UI fixture must contain real 16-bit serialized tiles', JSON.stringify(stage003Fixture));
    await waitFor('Stage 003 high-depth project import', async () => evaluate(client,
      "document.querySelector('#statusText')?.textContent==='Проект открыт' && document.querySelectorAll('.layer-row').length===1"));
    await waitFor('Stage 003 16-bit layer render',async()=>evaluate(client, "(() => {const c=document.querySelector('#editorCanvas');return c.width===8 && c.height===8 && c.getContext('2d').getImageData(4,4,1,1).data[0]>150;})()"));
    await stage003HeapSampler.snapshot('after-import-preview');
    const stage003ImportAndPreviewMs = Date.now() - stage003ImportStartedMs;
    const stage003FillStartedMs = Date.now();
    const stage003View = await evaluate(client, "(() => {\n  const zoom=document.querySelector('#zoomRange');\n  zoom.value='400';zoom.dispatchEvent(new Event('input',{bubbles:true}));\n  document.querySelector('[data-tool=\"marquee\"]').click();\n  const type=document.querySelector('#selectionType');\n  type.value='rect';type.dispatchEvent(new Event('change',{bubbles:true}));\n  const viewport=document.querySelector('#stageViewport');\n  viewport.scrollLeft=0;viewport.scrollTop=0;\n  document.querySelector('#canvasShell').scrollIntoView({block:'center',inline:'center'});\n  const canvas=document.querySelector('#editorCanvas'),rect=canvas.getBoundingClientRect();\n  const point=(x,y)=>({x:rect.left+rect.width*x/8,y:rect.top+rect.height*y/8});\n  const ctx=canvas.getContext('2d');\n  const before=Array.from(ctx.getImageData(4,4,1,1).data);\n  return {width:canvas.width,height:canvas.height,rectWidth:rect.width,rectHeight:rect.height,\n    start:point(2.6,2.6),end:point(5.5,5.5),before,hit:document.elementFromPoint(point(2.6,2.6).x,point(2.6,2.6).y)?.id,hitType:document.elementFromPoint(point(2.6,2.6).x,point(2.6,2.6).y)?.outerHTML?.slice(0,180)};\n})()");
    assert(stage003View.width===8 && stage003View.height===8 && stage003View.rectWidth>16 && stage003View.hit==='overlayCanvas' &&
      stage003View.before[0]>150 && stage003View.before[1]<40,
      'Stage 003 UI setup must display the defect at usable zoom', JSON.stringify(stage003View));
    const stage003Mouse = (type,coords,buttons) => client.send('Input.dispatchMouseEvent',{
      type,x:coords.x,y:coords.y,button:'left',buttons,clickCount:1,
    });
    await stage003Mouse('mouseMoved',stage003View.start,0);
    await stage003Mouse('mousePressed',stage003View.start,1);
    await stage003Mouse('mouseMoved',stage003View.end,1);
    await stage003Mouse('mouseReleased',stage003View.end,0);
    const stage003Observer = await evaluate(client, "(() => {\n  const post=Worker.prototype.postMessage;\n  window.__stage003UiWorkerJobs=0;\n  window.__stage003RestoreWorkerPost=()=>{Worker.prototype.postMessage=post;delete window.__stage003RestoreWorkerPost;};\n  Worker.prototype.postMessage=function(value,...args){\n    if(value?.selectedIndices instanceof Uint32Array)window.__stage003UiWorkerJobs++;\n    return post.call(this,value,...args);\n  };\n  const panel=document.querySelector('#contentAwareProgressPanel');\n  if(!panel?.hidden || !document.querySelector('#contentAwareProgressCancel'))return false;\n  window.__stage003Progress={shown:0,hidden:0};\n  const observer=new MutationObserver(records=>{\n    for(const change of records){\n      if(change.oldValue===null)window.__stage003Progress.hidden++;\n      else window.__stage003Progress.shown++;\n    }\n  });\n  observer.observe(panel,{attributes:true,attributeFilter:['hidden'],attributeOldValue:true});\n  window.__stage003RestoreProgress=()=>{observer.disconnect();delete window.__stage003RestoreProgress;};\n  return true;\n})()");
    assert(stage003Observer,'Stage 003 Worker dispatch observer must install');
    const stage003Selection = await evaluate(client, "(() => {\n  document.querySelector('.menu-button[data-menu=\"edit\"]').click();\n  const item=[...document.querySelectorAll('#menuPopover .menu-item')]\n    .find(button=>button.querySelector('span')?.textContent==='Контент-заливка выделения');\n  const enabled=Boolean(item&&!item.disabled);\n  if(enabled)item.click();\n  return {enabled,status:document.querySelector('#statusText')?.textContent,items:[...document.querySelectorAll('#menuPopover .menu-item')].map(el=>({text:el.textContent,disabled:el.disabled}))};\n})()");
    assert(stage003Selection.enabled,
      'Real marquee selection must enable Edit > Content-Aware Fill',JSON.stringify(stage003Selection));
    await waitFor('Stage 003 tiled UI Content-Aware Fill',async()=>evaluate(client,
      "document.querySelector('#statusText')?.textContent?.includes('tiled ') && window.__stage003UiWorkerJobs===1 && document.querySelector('#editorCanvas').getContext('2d').getImageData(4,4,1,1).data[0]<150"));
    // The command publishes status/history before requestAnimationFrame paints the new preview.
    // Wait for visible pixels as well to avoid racing the renderer in headless CI.
    const stage003Result = await evaluate(client, "(() => ({\n  status:document.querySelector('#statusText')?.textContent||'',\n  jobs:window.__stage003UiWorkerJobs||0,\n  pixel:Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(4,4,1,1).data),\n  history:[...document.querySelectorAll('#historyList .history-row')].map(row=>row.textContent)\n}))()");
    assert(stage003Result.jobs===1 && stage003Result.status.includes('восстановлено') &&
      stage003Result.history.filter(value=>value.includes('Контент-заливка')).length===1 &&
      stage003Result.pixel[0]<150,
      'UI tiled fill must dispatch exactly one real Worker job, repair the defect and commit once',
      JSON.stringify(stage003Result));
    const stage003Progress = await evaluate(client, "(() => ({shown:window.__stage003Progress?.shown,hidden:window.__stage003Progress?.hidden,panelHidden:document.querySelector('#contentAwareProgressPanel')?.hidden}))()");
    assert(stage003Progress.shown===1 && stage003Progress.hidden===1 && stage003Progress.panelHidden===true,
      'Actual native UI Content-Aware Worker must show and close its cancellable progress panel exactly once',
      JSON.stringify(stage003Progress));
    await evaluate(client,"window.__stage003RestoreProgress?.();true");
    await stage003HeapSampler.snapshot('after-worker-preview');
    const stage003SelectionWorkerPreviewMs = Date.now() - stage003FillStartedMs;
    await evaluate(client,"document.querySelector('#undoBtn').click();true");
    await waitFor('Stage 003 UI undo',async()=>evaluate(client,
      "document.querySelector('#editorCanvas').getContext('2d').getImageData(4,4,1,1).data[0]>150"));
    await evaluate(client,"document.querySelector('#redoBtn').click();true");
    await waitFor('Stage 003 UI redo',async()=>evaluate(client,
      "document.querySelector('#editorCanvas').getContext('2d').getImageData(4,4,1,1).data[0]<150"));
    await stage003HeapSampler.snapshot('after-undo-redo');
    const stage003HeapProfile = await stage003HeapSampler.stop();
    console.log('Stage 003 browser renderer heap profile:', JSON.stringify({
      kind:'stage003-file-ui-rgb16-tiled-worker-heap-samples-v1',
      fixture:'synthetic native .zpe RGB16 8x8 (NOT external PSD/PSB)',
      importAndPreviewMs:stage003ImportAndPreviewMs,
      selectionWorkerAndPreviewMs:stage003SelectionWorkerPreviewMs,
      ...stage003HeapProfile,
    }));
    await evaluate(client,"window.__stage003RestoreWorkerPost?.();true");
    console.log('Stage 003 tiled high-depth UI Worker regression:',JSON.stringify(stage003Result));
    assertNoBrowserErrors(errors,stderrState);

    await verifyBrowserHighDepthPsdPsbImport(client);
    assertNoBrowserErrors(errors,stderrState);

    await verifyLargeBrowserPsd16Worker(client,{evaluate,waitFor,assert,browserClient,testCancellation:true});
    assertNoBrowserErrors(errors,stderrState);

    await verifyLargeBrowserPsd16Worker(client,{
      evaluate,waitFor,assert,browserClient,fixtureKey:'rgb32psblarge',testCancellation:true,
    });
    assertNoBrowserErrors(errors,stderrState);


    // 036C: versioned, CI-revalidated stage samples during the actual 036B
    // Chromium PSD16/PSB32 UI paths. These are NOT native Worker/operation peaks.
    for (const fixtureKey of ['rgb16wide','rgb32psbwide']) {
      const wideSampler=createBrowserRendererHeapSampler(client,{processClient:browserClient});
      await wideSampler.start();
      const stageSamples=[];
      let quality;
      try {
        quality=await verifyBrowserWideConnectedNativeUi(client,{
          evaluate,waitFor,assert,fixtureKey,
          observeStage:async(phase,milestoneMs)=>{
            const sample=await wideSampler.snapshot(phase);
            stageSamples.push({
              phase,milestoneMs,observedAtUnixMs:Date.now(),
              samplerElapsedMs:sample.elapsedMs,
              rendererHeapBytes:sample.jsHeapUsedBytes,
              cdpPrivateMemoryBytes:Number.isSafeInteger(sample.processPrivateMemoryBytes)
                ? sample.processPrivateMemoryBytes : null,
              linuxRssBytes:Number.isSafeInteger(sample.chromiumRssBytes)
                ? sample.chromiumRssBytes : null,
              pidMembershipObserved:sample.pidMembershipObserved,
              workerTargetsObserved:sample.workerTargetsObserved,
              linuxIdentityObserved:sample.linuxIdentityObserved,
            });
          },
        });
      } finally {
        await wideSampler.stop();
      }
      const artifactPath=await writeWideConnectedBrowserArtifact({fixtureKey,quality,stageSamples});
      console.log('036C Chromium wide stage sample evidence:',JSON.stringify({
        fixtureKey,artifactPath,stages:stageSamples.length,
        disclaimer:'Informational CDP/Linux samples, NOT a Worker RSS or operation peak.',
      }));
      assertNoBrowserErrors(errors,stderrState);
    }

    await new Promise(resolve => setTimeout(resolve, 1_800)); // Let editor autosave quiesce.
    await verifyRecoveryIndexedDb(client);
    assertNoBrowserErrors(errors, stderrState);

    // 035: three real file:// reloads with delayed IndexedDB startup and
    // public recovery-modal actions. This runs before the native 010D series.
    await verifyBrowserDelayedRecoveryReloads(client, {
      evaluate, waitFor, assert,
      recoveryStorageSource: (await readFile(path.join(ROOT, 'src/core/recovery.js'), 'utf8')).replace(/^export /gm, ''),
    });
    assertNoBrowserErrors(errors, stderrState);

    // 010D: last scenario after a clean reload so the application's lazy
    // Worker controller loads only the test-instrumented source in this phase.
    await verifyBrowserUiLockMidKernel(client, { evaluate, waitFor, assert, browserClient,
      cancelViaButton:true });
    assertNoBrowserErrors(errors, stderrState);
    // 010D-C: real PSB32 Float32 active switch DURING CPU kernel write,
    // exact native little-endian word oracle across cancel + Undo/Redo.
    await verifyBrowserUiLockMidKernel(client, {
      evaluate, waitFor, assert, browserClient, fixtureKey:'rgb32psblarge',
    });
    assertNoBrowserErrors(errors, stderrState);
    // 010D-D: both document tabs are independently imported PSB32 Float32,
    // each with distinct native words, Worker Fill, Undo/Redo and History.
    await verifyBrowserUiLockMidKernel(client, {
      evaluate, waitFor, assert, browserClient,
      fixtureKey:'rgb32psblarge', secondNativeFixtureKey:'rgb32psblarge-alt',
    });
    assertNoBrowserErrors(errors, stderrState);

    console.log(`Browser smoke passed: ${browserExecutable}`);
    console.log(`Verified file URL: ${INDEX_URL}`);
  } finally {
    try { browserClient?.close(); } catch {}
    try { client?.close(); } catch {}
    if (browser.exitCode === null && !browser.killed) browser.kill('SIGTERM');
    await new Promise(resolve => {
      if (browser.exitCode !== null) return resolve();
      const timer = setTimeout(() => {
        if (browser.exitCode === null && !browser.killed) browser.kill('SIGKILL');
        resolve();
      }, 2_000);
      browser.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    await rm(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  }
}

runSmoke().catch(error => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
