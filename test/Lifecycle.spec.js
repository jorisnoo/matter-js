import { expect, test, vi } from 'vitest';
import { Bodies, Body, Composite, Detector, Engine, Events, Runner } from '../src/module/index.js';

test('event teardown is safe even when setup never subscribed', () => {
    for (const source of [Runner.create(), Body.create()]) {
        const handler = vi.fn();
        Events.off(source, 'tick', handler);
        Events.off(source, handler);
        Events.on(source, 'tick other', handler);
        Events.off(source, 'tick', handler);
        Events.trigger(source, 'tick other');
        expect(handler).toHaveBeenCalledOnce();
        expect(handler.mock.calls[0][0].name).toBe('other');
    }
});

test('removing a nested composite stops it invalidating its former world', () => {
    const world = Composite.create(), group = Composite.create(), child = Composite.create();
    Composite.add(world, group);
    Composite.add(group, child);
    Composite.remove(world, child, true);
    expect(child.parent).toBeNull();
    Composite.setModified(world, false, false, true);
    Composite.add(child, Body.create());
    expect(world.isModified).toBe(false);

    Composite.add(group, child);
    Composite.clear(world);
    expect(group.parent).toBeNull();
    expect(child.parent).toBe(group);
    Composite.add(world, group);
    Composite.clear(world, false, true);
    expect(group.parent).toBeNull();
    expect(child.parent).toBeNull();
});

test('removing an old reference leaves a reparented composite attached', () => {
    const old = Composite.create(), next = Composite.create(), child = Composite.create();
    Composite.add(old, child);
    Composite.add(next, child);
    Composite.remove(old, child);
    expect(child.parent).toBe(next);
});

test('a body created static can move again with its original material and mass', () => {
    const body = Bodies.rectangle(20, 30, 50, 50, {
        isStatic: true, mass: 7, inertia: 215, restitution: 0.4, friction: 0.25
    });
    for (let i = 0; i < 2; i++) {
        expect(body.mass).toBe(Infinity);
        expect(body.inverseMass).toBe(0);
        Body.setStatic(body, false);
        expect(body).toMatchObject({
            mass: 7, inverseMass: 1 / 7, density: 7 / 2500, inertia: 215,
            inverseInertia: 1 / 215, restitution: 0.4, friction: 0.25
        });
        Body.setStatic(body, true);
    }
    Body.setStatic(body, false);
    const engine = Engine.create();
    Composite.add(engine.world, body);
    Engine.update(engine);
    expect(body.position.y).toBeGreaterThan(30);
});

test.each([false, true])('compound mass uses the dynamic properties of all parts, static = %s', isStatic => {
    const make = (fixed) => [
        Bodies.rectangle(0, 0, 20, 20, { isStatic: fixed }),
        Bodies.rectangle(60, 0, 40, 20)
    ];
    const expected = Body.create({ parts: make(false) });
    const body = Body.create({ parts: make(true), isStatic });
    expect(body.parts.every(part => part.isStatic === isStatic)).toBe(true);
    if (isStatic) Body.setStatic(body, false);
    expect(body.position).toEqual(expected.position);
    expect(body.inertia).toBeCloseTo(expected.inertia);
    expect(body.parts.map(part => part.mass)).toEqual(expected.parts.map(part => part.mass));
});

test('a frozen body can be resized before it is released', () => {
    const body = Bodies.rectangle(0, 0, 40, 20, { isStatic: true });
    Body.scale(body, 2, 3);
    expect(body.mass).toBe(Infinity);
    Body.setStatic(body, false);
    const expected = Bodies.rectangle(0, 0, 80, 60);
    expect(body.mass).toBeCloseTo(expected.mass);
    expect(body.inertia).toBeCloseTo(expected.inertia);
});

test.each([true, false])('replacing parts preserves a parent with isStatic = %s', isStatic => {
    const body = Bodies.rectangle(400, 300, 10, 10, { isStatic });
    const parts = [420, 460].map(x => Bodies.rectangle(x, 300, 40, 40, { isStatic: x === 420 }));
    Body.setParts(body, parts);
    expect(body.parts.every(part => part.isStatic === isStatic)).toBe(true);
    if (isStatic) {
        expect(body.mass).toBe(Infinity);
        expect(body.inverseMass).toBe(0);
        Body.setStatic(body, false);
    }
    expect(body.mass).toBeCloseTo(3.2);
    expect(body.position).toEqual({ x: 440, y: 300 });
    expect(body.inertia).toBeCloseTo(2 * parts[0].inertia + 3.2 * 20 ** 2);
});

test('replacing parts away from the origin keeps collisions at the parts', () => {
    const body = Bodies.rectangle(400, 300, 10, 10);
    const parts = [400, 450].map(x => Bodies.rectangle(x, 300, 50, 50));
    const obstacle = Bodies.rectangle(400, 300, 10, 10);
    const detector = Detector.create({ bodies: [body, obstacle] });
    for (let i = 0; i < 2; i++) {
        Body.setParts(body, parts);
        expect(body.bounds).toEqual({ min: { x: 375, y: 275 }, max: { x: 475, y: 325 } });
        expect(Detector.collisions(detector)).toHaveLength(1);
    }
});
