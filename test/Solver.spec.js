import { expect, test } from 'vitest';
import { Bodies, Body, Composite, Engine, Events } from '../src/module/index.js';

function settle(solver, delta = 1000 / 60) {
    const engine = Engine.create({ solver });
    const floor = Bodies.rectangle(0, 20, 600, 40, { isStatic: true });
    const boxes = Array.from({ length: 10 }, (_, i) => Bodies.rectangle(0, -20 - 40 * i, 40, 40));
    Composite.add(engine.world, [floor, ...boxes]);
    for (let i = 0; i < 600; i++) Engine.update(engine, delta);
    return { engine, boxes, floor, compression: boxes.at(-1).position.y + 380 };
}

test.each([60, 120])('the stiff solver reduces stack compression at %i Hz', hz => {
    const classic = settle('classic', 1000 / hz);
    const stiff = settle('stiff', 1000 / hz);
    expect(stiff.compression).toBeGreaterThanOrEqual(0);
    expect(stiff.compression).toBeLessThan(classic.compression * 0.65);
    // Corrective impulses can leave residual velocity even at equilibrium.
    // Check actual motion and that the stack can enter sleep.
    const heights = stiff.boxes.map(body => body.position.y);
    for (let i = 0; i < 60; i++) Engine.update(stiff.engine, 1000 / hz);
    for (const [index, body] of stiff.boxes.entries()) {
        expect(body.position.x).toBeCloseTo(0, 6);
        expect(body.position.y).toBeCloseTo(heights[index], 6);
    }
    stiff.engine.enableSleeping = true;
    for (let i = 0; i < 2 * hz; i++) Engine.update(stiff.engine, 1000 / hz);
    expect(stiff.boxes.every(body => body.isSleeping)).toBe(true);
});

test('a cached correction does not move a box after contact ends', () => {
    const { engine, boxes, floor } = settle('stiff');
    const box = boxes[0];
    Composite.remove(engine.world, [floor, ...boxes.slice(1)]);
    engine.gravity.y = 0;
    Body.setVelocity(box, { x: 0, y: 0 });
    const start = { ...box.position };
    Engine.update(engine);
    expect(box.position).toEqual(start);
});

test('sensors report collisions without blocking motion or weakening solid contacts', () => {
    const trial = withSensor => {
        const engine = Engine.create({ solver: 'stiff' });
        const box = Bodies.rectangle(0, -60, 20, 20);
        const floor = Bodies.rectangle(0, 20, 200, 40, { isStatic: true });
        Composite.add(engine.world, [box, floor]);
        const hits = [];
        Events.on(engine, 'collisionStart', event => hits.push(...event.pairs.filter(pair => pair.isSensor)));
        if (withSensor) Composite.add(engine.world, Bodies.rectangle(0, -10, 60, 60, { isSensor: true, isStatic: true }));
        const positions = [];
        for (let i = 0; i < 100; i++) {
            Engine.update(engine);
            positions.push(box.position.y);
        }
        expect(hits).toHaveLength(withSensor ? 1 : 0);
        return positions;
    };
    expect(trial(true)).toEqual(trial(false));
});

test('the stiff solver retains bounce and handles resized compounds', () => {
    const engine = Engine.create({ solver: 'stiff' });
    const body = Body.create({
        parts: [-20, 20].map(x => Bodies.rectangle(x, -70, 30, 20)), restitution: 0.7
    });
    Body.scale(body, 1.5, 1.2);
    Composite.add(engine.world, [body, Bodies.rectangle(0, 20, 300, 40, { isStatic: true })]);
    const velocities = [];
    for (let i = 0; i < 120; i++) {
        Engine.update(engine);
        velocities.push(body.velocity.y);
    }
    expect(Math.min(...velocities)).toBeLessThan(-1);
    expect(Math.abs(body.position.x)).toBeLessThan(2);
    expect(body.position.y).toBeLessThan(-10);
});
