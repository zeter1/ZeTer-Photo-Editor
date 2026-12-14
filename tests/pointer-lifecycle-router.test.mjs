import test from 'node:test';
import assert from 'node:assert/strict';
import { createPointerLifecycleRouter } from '../src/interaction/pointer-lifecycle-router.js';

class FakePointerTarget {
  constructor() {
    this.handlers = new Map();
    this.captured = new Set();
    this.releases = [];
  }
  addEventListener(name, handler) { this.handlers.set(name, handler); }
  setPointerCapture(pointerId) { this.captured.add(pointerId); }
  hasPointerCapture(pointerId) { return this.captured.has(pointerId); }
  releasePointerCapture(pointerId) {
    if (!this.captured.has(pointerId)) {
      const error = new Error('pointer is not captured');
      error.name = 'NotFoundError';
      throw error;
    }
    this.captured.delete(pointerId);
    this.releases.push(pointerId);
  }
  dispatch(name, event) { return this.handlers.get(name)?.(event); }
}

test('parent event surface routes outside strokes while canvas exclusively owns capture',()=>{
  const target=new FakePointerTarget(),surface=new FakePointerTarget(),calls=[];
  const router=createPointerLifecycleRouter({target,eventTarget:surface,
    onPointerDown:e=>calls.push(['down',e.pointerId]),onPointerUp:e=>calls.push(['up',e.pointerId]),
    onPointerCancel:(e,c)=>calls.push(['cancel',c.reason]),
  });
  surface.dispatch('pointerdown',{pointerId:12});assert.ok(target.hasPointerCapture(12));assert.equal(surface.hasPointerCapture(12),false);
  surface.dispatch('pointerup',{pointerId:12});assert.equal(router.hasActivePointer(),false);assert.deepEqual(calls,[['down',12],['up',12]]);
  surface.dispatch('pointerdown',{pointerId:13});target.captured.delete(13);target.dispatch('lostpointercapture',{pointerId:13});
  assert.equal(router.hasActivePointer(),false);assert.deepEqual(calls.at(-1),['cancel','lostpointercapture']);
});

test('router owns one active pointer and keeps idle hover routing available', () => {
  const target = new FakePointerTarget();
  const calls = [];
  const router = createPointerLifecycleRouter({
    target,
    shouldStartPointer: event => event.button === 0,
    onPointerDown: event => calls.push(['down', event.pointerId]),
    onPointerMove: event => calls.push(['move', event.pointerId]),
    onPointerUp: event => calls.push(['up', event.pointerId]),
  });

  target.dispatch('pointerdown', { pointerId:1, button:1 });
  assert.equal(router.hasActivePointer(), false);
  target.dispatch('pointerdown', { pointerId:1, button:0 });
  assert.equal(router.isActivePointer(1), true);
  assert.equal(target.hasPointerCapture(1), true);

  target.dispatch('pointerdown', { pointerId:2, button:0 });
  target.dispatch('pointermove', { pointerId:2 });
  target.dispatch('pointermove', { pointerId:1 });
  target.dispatch('pointerup', { pointerId:2 });
  assert.equal(router.isActivePointer(1), true);

  target.dispatch('pointerup', { pointerId:1 });
  assert.equal(router.hasActivePointer(), false);
  assert.equal(target.hasPointerCapture(1), false);
  assert.deepEqual(target.releases, [1]);

  target.dispatch('pointermove', { pointerId:2 });
  assert.deepEqual(calls, [['down',1],['move',1],['up',1],['move',2]]);
});

test('pointercancel releases capture and reports the cancellation reason', () => {
  const target = new FakePointerTarget();
  const cancellations = [];
  const router = createPointerLifecycleRouter({
    target,
    onPointerCancel: (event, context) => cancellations.push([event.pointerId, context.reason]),
  });
  target.dispatch('pointerdown', { pointerId:7 });
  target.dispatch('pointercancel', { pointerId:7 });
  assert.equal(router.hasActivePointer(), false);
  assert.deepEqual(target.releases, [7]);
  assert.deepEqual(cancellations, [[7, 'pointercancel']]);
});

test('unexpected lostpointercapture cancels the gesture without double releasing capture', () => {
  const target = new FakePointerTarget();
  const cancellations = [];
  const router = createPointerLifecycleRouter({
    target,
    onPointerCancel: (event, context) => cancellations.push([event.pointerId, context.reason]),
  });
  target.dispatch('pointerdown', { pointerId:9 });
  target.captured.delete(9);
  target.dispatch('lostpointercapture', { pointerId:9 });
  assert.equal(router.hasActivePointer(), false);
  assert.deepEqual(target.releases, []);
  assert.deepEqual(cancellations, [[9, 'lostpointercapture']]);
  target.dispatch('pointercancel', { pointerId:9 });
  assert.deepEqual(cancellations, [[9, 'lostpointercapture']]);
});

test('external release clears ownership and capture without synthesizing a domain cancel', () => {
  const target = new FakePointerTarget();
  const cancellations = [];
  const router = createPointerLifecycleRouter({
    target,
    onPointerCancel: (event, context) => cancellations.push([event.pointerId, context.reason]),
  });
  target.dispatch('pointerdown', { pointerId:10 });
  assert.equal(router.releaseActivePointer(), true);
  assert.equal(router.hasActivePointer(), false);
  assert.deepEqual(target.releases, [10]);
  target.dispatch('lostpointercapture', { pointerId:10 });
  assert.deepEqual(cancellations, []);
});

test('router releases ownership even when a pointerup callback rejects', async () => {
  const target = new FakePointerTarget();
  const router = createPointerLifecycleRouter({
    target,
    onPointerUp: async () => { throw new Error('release failure'); },
  });
  target.dispatch('pointerdown', { pointerId:11 });
  await assert.rejects(target.dispatch('pointerup', { pointerId:11 }), /release failure/);
  assert.equal(router.hasActivePointer(), false);
  assert.deepEqual(target.releases, [11]);
});

test('failed setPointerCapture clears ownership before a same-ID retry', () => {
  const target = new FakePointerTarget();
  const capture = target.setPointerCapture.bind(target);
  let attempts = 0;
  let started = 0;
  target.setPointerCapture = pointerId => {
    if (++attempts === 1) {
      const error = new Error('cannot capture a missing pointer');
      error.name = 'InvalidStateError';
      throw error;
    }
    capture(pointerId);
  };
  const router = createPointerLifecycleRouter({
    target,
    onPointerDown: () => { started += 1; },
  });

  assert.throws(
    () => target.dispatch('pointerdown', { pointerId: 17 }),
    error => error.name === 'InvalidStateError',
  );
  assert.equal(router.hasActivePointer(), false, 'failed capture must not reserve pointer ownership');
  assert.equal(target.hasPointerCapture(17), false);
  assert.deepEqual(target.releases, [], 'a pointer never captured must not be released');
  assert.equal(started, 0, 'the domain handler must not run after capture acquisition fails');

  target.dispatch('pointerdown', { pointerId: 17 });
  assert.equal(router.isActivePointer(17), true, 'the same pointer ID should be accepted on retry');
  assert.equal(target.hasPointerCapture(17), true);
  assert.equal(started, 1);
  target.dispatch('pointerup', { pointerId: 17 });
  assert.equal(router.hasActivePointer(), false);
  assert.deepEqual(target.releases, [17]);
});

test('synchronous pointerdown failure releases capture and permits a new gesture', () => {
  const target = new FakePointerTarget();
  let attempts = 0;
  const router = createPointerLifecycleRouter({
    target,
    onPointerDown: () => {
      if (++attempts === 1) throw new Error('begin failed');
    },
  });
  assert.throws(() => target.dispatch('pointerdown', { pointerId:17 }), /begin failed/);
  assert.equal(router.hasActivePointer(), false);
  assert.equal(target.hasPointerCapture(17), false);
  assert.deepEqual(target.releases, [17]);
  target.dispatch('pointerdown', { pointerId:18 });
  assert.equal(router.isActivePointer(18), true);
  target.dispatch('pointerup', { pointerId:18 });
  assert.deepEqual(target.releases, [17, 18]);
});

test('rejected async pointerdown releases capture and permits a retry', async () => {
  const target = new FakePointerTarget();
  let rejectBegin;
  let attempts = 0;
  const router = createPointerLifecycleRouter({
    target,
    onPointerDown: () => ++attempts === 1
      ? new Promise((resolve, reject) => { rejectBegin = reject; })
      : Promise.resolve(),
  });
  const pending = target.dispatch('pointerdown', { pointerId:20 });
  assert.equal(router.isActivePointer(20), true);
  rejectBegin(new Error('async begin failed'));
  await assert.rejects(pending, /async begin failed/);
  assert.equal(router.hasActivePointer(), false);
  assert.equal(target.hasPointerCapture(20), false);
  assert.deepEqual(target.releases, [20]);
  await target.dispatch('pointerdown', { pointerId:21 });
  assert.equal(router.isActivePointer(21), true);
  target.dispatch('pointerup', { pointerId:21 });
  assert.deepEqual(target.releases, [20, 21]);
});

test('late failure from a prior pointerdown never releases a newer same-ID gesture', async () => {
  const target = new FakePointerTarget();
  let rejectFirst;
  let attempts = 0;
  const router = createPointerLifecycleRouter({
    target,
    onPointerDown: () => ++attempts === 1
      ? new Promise((resolve, reject) => { rejectFirst = reject; })
      : undefined,
  });
  const oldPending = target.dispatch('pointerdown', { pointerId:22 });
  target.dispatch('pointerup', { pointerId:22 });
  target.dispatch('pointerdown', { pointerId:22 });
  assert.equal(router.isActivePointer(22), true);
  rejectFirst(new Error('old begin failed'));
  await assert.rejects(oldPending, /old begin failed/);
  assert.equal(router.isActivePointer(22), true);
  assert.equal(target.hasPointerCapture(22), true);
  target.dispatch('pointerup', { pointerId:22 });
  assert.deepEqual(target.releases, [22, 22]);
});

test('stale lostpointercapture from a released gesture never cancels a new capture with the same pointerId', () => {
  const target=new FakePointerTarget(),cancellations=[];
  const router=createPointerLifecycleRouter({target,
    onPointerCancel:(event,context)=>cancellations.push([event.pointerId,context.reason]),
  });
  target.dispatch('pointerdown',{pointerId:23});
  target.dispatch('pointerup',{pointerId:23});
  assert.equal(target.hasPointerCapture(23),false);
  target.dispatch('pointerdown',{pointerId:23});
  assert.equal(target.hasPointerCapture(23),true);
  // A queued lostpointercapture from the previous release is delivered late.
  target.dispatch('lostpointercapture',{pointerId:23});
  assert.equal(router.isActivePointer(23),true);
  assert.equal(target.hasPointerCapture(23),true);
  assert.deepEqual(cancellations,[]);
  target.dispatch('pointerup',{pointerId:23});
  assert.deepEqual(target.releases,[23,23]);
});
