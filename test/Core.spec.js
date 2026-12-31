import { execFileSync } from 'node:child_process';
import { expect, test, vi } from 'vitest';
import Resurrect from 'matter-tools/libs/resurrect-js/resurrect.js';
import Matter, { Bodies, Body, Common, Composite, Constraint, Engine, Events, Mouse, MouseConstraint } from '../src/module/index.js';

test('module export condition resolves the source classes and assembled namespace', () => {
    execFileSync(process.execPath, ['--conditions=module', '--input-type=module', '-e', `
        import assert from 'node:assert/strict';
        import Matter, { Body } from 'matter-js';
        import SourceBody from './src/body/Body.js';
        assert.equal(Body, SourceBody);
        assert.equal(Matter.Body, Body);
        assert.ok(Matter.Bodies.rectangle(0, 0, 20, 20) instanceof Body);
    `], { cwd: new URL('../', import.meta.url) });
});

test('an object plugin installs once and can hook the named Body factory', () => {
    const create = Body.create;
    const { uses, used } = Matter;
    const calls = [];
    const plugin = {
        name: 'test-body-hooks', version: '1.0.0',
        install(module) {
            expect(module).toBe(Matter);
            calls.push('install');
            module.before('Body.create', options => {
                calls.push('before');
                options.label = 'hooked';
            });
            module.after('Body.create', function() {
                calls.push(this.label);
                this.plugin.seen = true;
            });
        }
    };
    try {
        Matter.used = [...used];
        Matter.use(plugin);
        Matter.use(plugin.name);
        const body = Body.create({});
        expect(calls).toEqual(['install', 'before', 'hooked']);
        expect(body).toBeInstanceOf(Body);
        expect(body.plugin.seen).toBe(true);
    } finally {
        Body.create = create;
        Matter.uses = uses;
        Matter.used = used;
        delete Matter.Plugin._registry[plugin.name];
    }
});

test('deep merge copies own fields without modifying inherited defaults', () => {
    const defaults = { render: { visible: true } };
    const options = Object.create({ label: 'inherited' });
    options.render = { opacity: 0.5 };
    const result = Common.extend(Object.create(defaults), options);
    expect(Object.keys(result)).toEqual(['render']);
    expect(result.render).toEqual({ opacity: 0.5 });
    expect(result.render).not.toBe(options.render);
    expect(defaults.render).toEqual({ visible: true });
});

test.each(['constructor', 'prototype', '__proto__'])('reserved field %s is not an option or path', key => {
    const record = Object.create(null);
    record[key] = 'ignored';
    record.label = 'kept';
    expect(Object.keys(Common.extend({}, { nested: record }).nested)).toEqual(['label']);
    expect(Object.keys(Common.extend({}, false, record))).toEqual(['label']);
    expect(() => Common.get(record, key)).toThrow(TypeError);
    expect(() => Common.set(record, key, 'replacement')).toThrow(TypeError);
    expect(record[key]).toBe('ignored');
});

test('get and set traverse the same slice of an ordinary option path', () => {
    const options = { render: { visible: false } };
    const path = 'options.render.visible.value';
    expect(Common.set(options, path, true, 1, -1)).toBe(true);
    expect(Common.get(options, path, 1, -1)).toBe(true);
    expect(options.render.visible).toBe(true);
});

test('compound inertia uses distances from the mass-weighted centre', () => {
    const a = Bodies.rectangle(0, 0, 10, 10);
    const b = Bodies.rectangle(90, 120, 20, 10);
    const compound = Body.create({ parts: [a, b] });
    expect(compound.position.x).toBeCloseTo(60);
    expect(compound.position.y).toBeCloseTo(80);
    const expected = a.inertia + a.mass * 100 ** 2 + b.inertia + b.mass * 50 ** 2;
    expect(compound.inertia).toBeCloseTo(expected, 10);
    expect(compound.inverseInertia).toBeCloseTo(1 / expected, 12);
});

test('constraints preserve plugin options and have independent defaults', () => {
    const points = { pointA: { x: 0, y: 0 }, pointB: { x: 1, y: 1 } };
    const plugin = { spring: true };
    expect(Constraint.create({ ...points, plugin }).plugin).toBe(plugin);
    expect(Constraint.create(points).plugin).not.toBe(Constraint.create(points).plugin);
});

test('rebinding a mouse releases its old target and adopts the new pixel ratio', () => {
    const first = Object.assign(new EventTarget(), { getAttribute: () => '1' });
    const second = Object.assign(new EventTarget(), { getAttribute: () => '2' });
    const mouse = Matter.Mouse.create(first);
    first.dispatchEvent(new Event('wheel'));
    mouse.button = 0;
    Matter.Mouse.setElement(mouse, second);
    expect(mouse.pixelRatio).toBe(2);
    expect(mouse.button).toBe(-1);
    const wheel = new Event('wheel', { cancelable: true });
    first.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
    expect(mouse.sourceEvents.mousewheel).toBeNull();
    second.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(mouse.sourceEvents.mousewheel).toBe(wheel);
});

test('fractional scaling preserves pointer coordinates on creation and rebinding', () => {
    vi.stubGlobal('document', { documentElement: {} });
    vi.stubGlobal('window', { pageXOffset: 0, pageYOffset: 0 });
    const canvas = ratio => Object.assign(new EventTarget(), {
        getAttribute: () => String(ratio),
        getBoundingClientRect: () => ({ left: 0, top: 0 }),
        clientWidth: 400, clientHeight: 400,
        width: 400 * ratio, height: 400 * ratio
    });
    try {
        const mouse = Matter.Mouse.create(canvas(1.25));
        mouse.mousemove({ pageX: 200, pageY: 100 });
        expect(mouse.position).toEqual({ x: 200, y: 100 });
        Matter.Mouse.setElement(mouse, canvas(1.5));
        mouse.mousemove({ pageX: 100, pageY: 200 });
        expect(mouse.position).toEqual({ x: 100, y: 200 });
    } finally {
        vi.unstubAllGlobals();
    }
});

test('dragging ends when released outside the element, on window blur, on touchcancel, or on missed release', () => {
    const win = Object.assign(new EventTarget(), { pageXOffset: 0, pageYOffset: 0 });
    vi.stubGlobal('document', { documentElement: {} });
    vi.stubGlobal('window', win);

    const makeCanvas = (ownerWindow) => Object.assign(new EventTarget(), {
        ownerDocument: { defaultView: ownerWindow },
        getAttribute: () => '1',
        getBoundingClientRect: () => ({ left: 0, top: 0 }),
        clientWidth: 600, clientHeight: 400,
        width: 600, height: 400
    });

    const pointerEvent = (type, { cancelable = true, ...props } = {}) => Object.assign(new Event(type, { cancelable }), props);

    try {
        const canvas = makeCanvas(win);
        const engine = Engine.create();
        const box = Bodies.rectangle(200, 150, 60, 60);
        Composite.add(engine.world, box);

        const mouse = Mouse.create(canvas);
        const mouseConstraint = MouseConstraint.create(engine, { mouse });
        Composite.add(engine.world, mouseConstraint);

        const events = [];
        Events.on(mouseConstraint, 'startdrag', () => events.push('startdrag'));
        Events.on(mouseConstraint, 'enddrag', () => events.push('enddrag'));
        Events.on(mouseConstraint, 'mouseup', () => events.push('mouseup'));

        // Unrelated mouseup outside the canvas while idle must not fire mouseup or overwrite position
        win.dispatchEvent(pointerEvent('mouseup', { pageX: 50, pageY: 50 }));
        Engine.update(engine, 1000 / 60);
        expect(events).toEqual([]);
        expect(mouse.position).toEqual({ x: 0, y: 0 });

        // 1. Press on box, drag, release outside the canvas (window receives mouseup)
        canvas.dispatchEvent(pointerEvent('mousedown', { button: 0, pageX: box.position.x, pageY: box.position.y }));
        Engine.update(engine, 1000 / 60);
        expect(mouseConstraint.body).toBe(box);
        expect(events).toEqual(['startdrag']);

        win.dispatchEvent(pointerEvent('mouseup', { button: 0, pageX: 700, pageY: 120 }));
        Engine.update(engine, 1000 / 60);
        expect(mouse.button).toBe(-1);
        expect(mouseConstraint.body).toBeNull();
        expect(events).toEqual(['startdrag', 'enddrag', 'mouseup']);

        // Moving back over the canvas with no button held does not re-grab the box
        canvas.dispatchEvent(pointerEvent('mousemove', { pageX: 150, pageY: 120 }));
        const yAfterRelease = box.position.y;
        for (let i = 0; i < 20; i++) Engine.update(engine, 1000 / 60);
        expect(box.position.y).toBeGreaterThan(yAfterRelease + 10);

        // 2. Touch drag cancelled via non-cancelable touchcancel (with and without changedTouches)
        Body.setPosition(box, { x: 200, y: 150 });
        Body.setVelocity(box, { x: 0, y: 0 });
        events.length = 0;
        canvas.dispatchEvent(pointerEvent('touchstart', { changedTouches: [{ pageX: 200, pageY: 150 }] }));
        Engine.update(engine, 1000 / 60);
        expect(mouseConstraint.body).toBe(box);

        canvas.dispatchEvent(pointerEvent('touchcancel', { cancelable: false, changedTouches: [] }));
        Engine.update(engine, 1000 / 60);
        expect(mouse.button).toBe(-1);
        expect(mouseConstraint.body).toBeNull();
        expect(Number.isFinite(mouse.position.x) && Number.isFinite(mouse.position.y)).toBe(true);
        expect(events).toEqual(['startdrag', 'enddrag', 'mouseup']);

        // 3. Window blur ends drag without corrupting mouse.position
        Body.setPosition(box, { x: 200, y: 150 });
        Body.setVelocity(box, { x: 0, y: 0 });
        events.length = 0;
        canvas.dispatchEvent(pointerEvent('mousedown', { button: 0, pageX: 200, pageY: 150 }));
        Engine.update(engine, 1000 / 60);
        expect(mouseConstraint.body).toBe(box);

        win.dispatchEvent(new Event('blur'));
        Engine.update(engine, 1000 / 60);
        expect(mouse.button).toBe(-1);
        expect(mouseConstraint.body).toBeNull();
        expect(mouse.position).toEqual({ x: 200, y: 150 });
        expect(events).toEqual(['startdrag', 'enddrag']);

        // 4. Missed release recovered when trusted mousemove reports buttons === 0
        Body.setPosition(box, { x: 200, y: 150 });
        Body.setVelocity(box, { x: 0, y: 0 });
        events.length = 0;
        canvas.dispatchEvent(pointerEvent('mousedown', { button: 0, pageX: 200, pageY: 150 }));
        Engine.update(engine, 1000 / 60);
        expect(mouseConstraint.body).toBe(box);

        // Synthetic mousemove without isTrusted does not unexpectedly cancel a synthetic drag
        mouse.mousemove({ pageX: 210, pageY: 150, buttons: 0, isTrusted: false });
        expect(mouse.button).toBe(0);

        // Trusted mousemove with no buttons pressed clears the stuck button
        mouse.mousemove({ pageX: 150, pageY: 120, buttons: 0, isTrusted: true });
        Engine.update(engine, 1000 / 60);
        expect(mouse.button).toBe(-1);
        expect(mouseConstraint.body).toBeNull();
        expect(events).toEqual(['startdrag', 'enddrag']);

        // 5. Rebinding removes touchcancel on the old element and mouseup/blur on the old window
        const otherWin = Object.assign(new EventTarget(), { pageXOffset: 0, pageYOffset: 0 });
        const secondCanvas = makeCanvas(otherWin);
        Mouse.setElement(mouse, secondCanvas);

        secondCanvas.dispatchEvent(pointerEvent('mousedown', { button: 0, pageX: 10, pageY: 10 }));
        canvas.dispatchEvent(pointerEvent('touchcancel', { changedTouches: [{ pageX: 10, pageY: 10 }] }));
        win.dispatchEvent(pointerEvent('mouseup', { button: 0, pageX: 10, pageY: 10 }));
        win.dispatchEvent(new Event('blur'));
        expect(mouse.button).toBe(0);

        otherWin.dispatchEvent(pointerEvent('mouseup', { button: 0, pageX: 10, pageY: 10 }));
        expect(mouse.button).toBe(-1);
    } finally {
        vi.unstubAllGlobals();
    }
});

test('a mouse listens on the window only while pressed, so removed elements can be freed', () => {
    const makeWindow = () => {
        const win = Object.assign(new EventTarget(), { pageXOffset: 0, pageYOffset: 0, active: new Set() });
        const { addEventListener, removeEventListener } = win;
        win.addEventListener = (type, listener, options) => {
            win.active.add(listener);
            addEventListener.call(win, type, listener, options);
        };
        win.removeEventListener = (type, listener) => {
            win.active.delete(listener);
            removeEventListener.call(win, type, listener);
        };
        return win;
    };
    const makeCanvas = (ownerWindow) => Object.assign(new EventTarget(), {
        ownerDocument: { defaultView: ownerWindow },
        getAttribute: () => '1',
        getBoundingClientRect: () => ({ left: 0, top: 0 }),
        clientWidth: 600, clientHeight: 400,
        width: 600, height: 400
    });
    const point = { pageX: 10, pageY: 10 };
    const send = (target, type, props) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));

    const win = makeWindow();
    vi.stubGlobal('document', { documentElement: {} });
    vi.stubGlobal('window', win);

    try {
        const canvas = makeCanvas(win);
        const mouse = Mouse.create(canvas);
        const press = () => send(canvas, 'mousedown', { button: 0, ...point });
        const touch = (type) => send(canvas, type, { changedTouches: [point] });
        const expectHeld = () => {
            expect(mouse.button).toBe(0);
            expect(win.active.size).toBe(2);
        };
        const expectReleased = () => {
            expect(mouse.button).toBe(-1);
            expect(win.active.size).toBe(0);
        };

        expectReleased();
        send(canvas, 'mousemove', point);
        expectReleased();

        const releases = {
            'on the element': () => send(canvas, 'mouseup', { button: 0, ...point }),
            'outside the element': () => send(win, 'mouseup', { button: 0, ...point }),
            'by window blur': () => send(win, 'blur'),
            'missed': () => mouse.mousemove({ ...point, buttons: 0, isTrusted: true })
        };
        for (const release of Object.values(releases)) {
            press();
            press();
            expectHeld();
            release();
            expectReleased();
        }

        for (const type of ['touchend', 'touchcancel']) {
            touch('touchstart');
            touch('touchmove');
            expectHeld();
            touch(type);
            expectReleased();
        }

        // A touch that keeps moving after a blur presses again and can still be ended by another blur
        touch('touchstart');
        send(win, 'blur');
        expectReleased();
        touch('touchmove');
        expectHeld();
        send(win, 'blur');
        expectReleased();

        // A button reset by the application does not leave the listeners behind
        press();
        mouse.button = -1;
        send(win, 'mouseup', { button: 0, ...point });
        expectReleased();

        // Rebinding to the same element keeps the press, a different element ends it
        press();
        Mouse.setElement(mouse, canvas);
        expectHeld();
        const otherWin = makeWindow();
        Mouse.setElement(mouse, makeCanvas(otherWin));
        expectReleased();
        expect(otherWin.active.size).toBe(0);
    } finally {
        vi.unstubAllGlobals();
    }
});

test('Engine.create({ world }) detects collisions for an already-stepped or restored world', () => {
    const engine = Engine.create();
    const floor = Bodies.rectangle(400, 600, 800, 60, { isStatic: true });
    const box = Bodies.rectangle(400, 500, 40, 40);
    Composite.add(engine.world, [floor, box]);

    for (let i = 0; i < 60; i++) {
        Engine.update(engine, 1000 / 60);
    }
    const settledY = box.position.y;
    expect(engine.world.isModified).toBe(false);
    expect(settledY).toBeCloseTo(550, 0);

    // Passing the already-stepped world directly to a new engine
    const resumed = Engine.create({ world: engine.world });
    for (let i = 0; i < 120; i++) {
        Engine.update(resumed, 1000 / 60);
    }
    expect(resumed.detector.bodies).toHaveLength(2);
    expect(box.position.y).toBeCloseTo(settledY, 0);

    // Restoring a snapshot in a fresh session (Common._nextId reset) and passing it via { world }
    const serializer = new Resurrect({
        prefix: '$',
        cleanup: true,
        resolver: new Resurrect.NamespaceResolver(Matter)
    });
    const compound = Body.create({
        parts: [Bodies.rectangle(200, 520, 30, 30), Bodies.rectangle(230, 520, 30, 30)]
    });
    Composite.add(resumed.world, compound);
    for (let i = 0; i < 30; i++) {
        Engine.update(resumed, 1000 / 60);
    }
    const snapshot = serializer.stringify(resumed.world);

    const savedNextId = Common._nextId;
    try {
        Common._nextId = 0;
        const restoredWorld = serializer.resurrect(snapshot);
        const fromSnapshot = Engine.create({ world: restoredWorld });
        const added = Bodies.rectangle(500, 450, 40, 40);
        Composite.add(fromSnapshot.world, added);

        const ids = Composite.allBodies(fromSnapshot.world).flatMap((b) =>
            b.parts.length > 1 ? b.parts.map((p) => p.id) : [b.id]
        );
        expect(new Set(ids).size).toBe(ids.length);

        for (let i = 0; i < 120; i++) {
            Engine.update(fromSnapshot, 1000 / 60);
        }
        expect(fromSnapshot.detector.bodies).toHaveLength(4);
        expect(added.position.y).toBeCloseTo(550, 0);
        for (const body of Composite.allBodies(fromSnapshot.world)) {
            if (!body.isStatic) {
                expect(body.position.y).toBeLessThan(580);
            }
        }
    } finally {
        Common._nextId = Math.max(Common._nextId, savedNextId);
    }
});

test('Engine.merge assigns fresh ids to compound body parts so new bodies do not collide on ids', () => {
    const serializer = new Resurrect({
        prefix: '$',
        cleanup: true,
        resolver: new Resurrect.NamespaceResolver(Matter)
    });

    const savedNextId = Common._nextId;
    try {
        Common._nextId = 0;
        const source = Engine.create();
        const floor = Bodies.rectangle(400, 600, 1200, 60, { isStatic: true });
        const compounds = [0, 1, 2].map((i) => Body.create({
            parts: [
                Bodies.rectangle(150 + i * 120, 500, 30, 30),
                Bodies.rectangle(180 + i * 120, 500, 30, 30)
            ]
        }));
        Composite.add(source.world, [floor, ...compounds]);
        for (let i = 0; i < 60; i++) {
            Engine.update(source, 1000 / 60);
        }

        const snapshot = serializer.stringify(source.world);

        // Simulate a fresh page/process where Common._nextId starts back at 0
        Common._nextId = 0;
        const restoredWorld = serializer.resurrect(snapshot);
        const resumed = Engine.create();
        Engine.merge(resumed, { world: restoredWorld });
        Engine.update(resumed, 1000 / 60);

        const boxes = Array.from({ length: 8 }, (_, i) =>
            Bodies.rectangle(520 + i * 40, 450, 30, 30)
        );
        Composite.add(resumed.world, boxes);

        const allIds = Composite.allBodies(resumed.world).flatMap((body) =>
            body.parts.length > 1 ? body.parts.map((part) => part.id) : [body.id]
        );
        expect(new Set(allIds).size).toBe(allIds.length);

        for (let i = 0; i < 400; i++) {
            Engine.update(resumed, 1000 / 60);
        }

        for (const box of boxes) {
            expect(box.position.y).toBeCloseTo(555, 0);
        }
    } finally {
        Common._nextId = Math.max(Common._nextId, savedNextId);
    }
});

test('Body.scale and Composite.scale preserve compound rotational inertia and handle off-centre scaling', () => {
    const makeCompound = (sx, sy) => Body.create({
        parts: [
            Bodies.rectangle(-100 * sx, 0, 20 * sx, 20 * sy),
            Bodies.rectangle(100 * sx, 0, 20 * sx, 20 * sy)
        ]
    });

    const body = makeCompound(1, 1);
    const originalInertia = body.inertia;

    // Scaling by 1x changes nothing
    Body.scale(body, 1, 1);
    expect(body.inertia).toBeCloseTo(originalInertia, 10);
    expect(body.inverseInertia).toBeCloseTo(1 / originalInertia, 12);

    // Scaling to 2x matches a compound body built at 2x
    Body.scale(body, 2, 2);
    const built2x = makeCompound(2, 2);
    expect(body.inertia).toBeCloseTo(built2x.inertia, 8);
    expect(body.inverseInertia).toBeCloseTo(built2x.inverseInertia, 12);

    // Scaling back to 1x restores original inertia
    Body.scale(body, 0.5, 0.5);
    expect(body.inertia).toBeCloseTo(originalInertia, 8);

    // Non-uniform scaling matches a body built with those dimensions
    const nonUniform = makeCompound(1, 1);
    Body.scale(nonUniform, 2, 1);
    const builtNonUniform = makeCompound(2, 1);
    expect(nonUniform.inertia).toBeCloseTo(builtNonUniform.inertia, 8);

    // Composite.scale updates compound body inertia consistently
    const composite = Composite.create();
    const inComposite = makeCompound(1, 1);
    Composite.add(composite, inComposite);
    Composite.scale(composite, 1.5, 1.5, { x: 0, y: 0 });
    const built15x = makeCompound(1.5, 1.5);
    expect(inComposite.inertia).toBeCloseTo(built15x.inertia, 8);

    // Single-part body scaled around an external point computes inertia about its new centre
    const single = Bodies.rectangle(100, 0, 20, 20);
    Body.scale(single, 2, 2, { x: 0, y: 0 });
    const singleBuilt2x = Bodies.rectangle(200, 0, 40, 40);
    expect(single.position).toEqual({ x: 200, y: 0 });
    expect(single.inertia).toBeCloseTo(singleBuilt2x.inertia, 8);

    // Static compound bodies retain infinite mass and inertia
    const staticCompound = Body.create({
        parts: [Bodies.rectangle(-50, 0, 20, 20), Bodies.rectangle(50, 0, 20, 20)],
        isStatic: true
    });
    Body.scale(staticCompound, 2, 2);
    expect(staticCompound.mass).toBe(Infinity);
    expect(staticCompound.inertia).toBe(Infinity);
    expect(staticCompound.inverseInertia).toBe(0);
});

test('unrelated buttons and fingers cannot move or end an active drag', () => {
    const win = Object.assign(new EventTarget(), { pageXOffset: 0, pageYOffset: 0 });
    const canvas = Object.assign(new EventTarget(), {
        getAttribute: () => null, getBoundingClientRect: () => ({ left: 0, top: 0 }),
        clientWidth: 400, clientHeight: 400
    });
    vi.stubGlobal('document', { documentElement: {} });
    vi.stubGlobal('window', win);

    try {
        const mouse = Mouse.create(canvas);
        const point = { pageX: 5, pageY: 10, identifier: 0 };
        const other = { pageX: 100, pageY: 200, identifier: 3 };
        const send = (target, type, detail) => target.dispatchEvent(Object.assign(new Event(type), detail));
        send(canvas, 'touchstart', { changedTouches: [point] });
        Mouse.clearSourceEvents(mouse);
        send(canvas, 'touchstart', { changedTouches: [other] });
        send(canvas, 'touchmove', { changedTouches: [other] });
        send(canvas, 'touchcancel', { changedTouches: [other] });
        send(win, 'mouseup', { button: 0, ...other });
        mouse.mousemove({ ...other, isTrusted: true, buttons: 0 });
        expect(mouse.button).toBe(0);
        expect(mouse.position).toEqual({ x: 5, y: 10 });
        expect(mouse.sourceEvents.mouseup).toBeNull();
        send(canvas, 'touchend', { changedTouches: [other, { ...point, pageX: 15 }] });
        expect(mouse.button).toBe(-1);
        expect(mouse.mouseupPosition).toEqual({ x: 15, y: 10 });

        send(canvas, 'touchstart', { changedTouches: [point] });
        send(canvas, 'touchstart', { changedTouches: [other] });
        send(canvas, 'touchend', { changedTouches: [point] });
        send(canvas, 'touchmove', { changedTouches: [other] });
        expect(mouse.button).toBe(-1);
        expect(mouse.position).toEqual({ x: 5, y: 10 });

        send(canvas, 'touchstart', { changedTouches: [point] });
        send(win, 'blur');
        send(canvas, 'touchmove', { changedTouches: [other] });
        expect(mouse.button).toBe(-1);
        send(canvas, 'touchmove', { changedTouches: [point] });
        expect(mouse.button).toBe(0);
        send(canvas, 'touchend', { changedTouches: [point] });

        send(canvas, 'mousedown', { button: 0, ...point });
        send(canvas, 'touchcancel', { changedTouches: [point] });
        send(win, 'mouseup', { button: 1, ...other });
        expect(mouse.button).toBe(0);
        send(win, 'mouseup', { button: 0, ...point });
        expect(mouse.button).toBe(-1);

        send(canvas, 'mousedown', { button: 0, ...point });
        mouse.mousemove({ ...point, isTrusted: true, buttons: 2 });
        expect(mouse.button).toBe(-1);
    } finally {
        vi.unstubAllGlobals();
    }
});
