import { expect, test } from 'vitest';
import { Bodies, Body, Composite, Engine, Events } from '../src/module/index.js';

const step = (engine, count = 1) => {
    for (let i = 0; i < count; i++) Engine.update(engine, 1000 / 60);
};

const stack = () => {
    const engine = Engine.create({ enableSleeping: true });
    const floor = Bodies.rectangle(0, 100, 500, 20, { isStatic: true });
    const group = Composite.create();
    const base = Bodies.rectangle(0, 70, 40, 40);
    const lower = Bodies.rectangle(0, 30, 40, 40);
    const upper = Bodies.rectangle(0, -10, 40, 40);
    const other = Bodies.rectangle(120, 70, 40, 40);
    const sensor = Bodies.rectangle(0, 30, 160, 30, { isSensor: true, isStatic: true });
    Composite.add(group, base);
    Composite.add(engine.world, [group, floor, lower, upper, other, sensor]);
    step(engine, 300);
    for (const box of [base, lower, upper, other]) expect(box.isSleeping).toBe(true);
    return { engine, group, floor, base, lower, upper, other, sensor };
};

test.each(['body', 'group', 'clear'])('a sleeping stack falls when it loses its support via %s', mode => {
    const { engine, group, base, lower, upper, other } = stack();
    const wake = [];
    for (const box of [lower, upper, other]) Events.on(box, 'sleepEnd', () => wake.push(box.id));
    const y = upper.position.y;
    if (mode === 'body') Composite.remove(engine.world, base, true);
    if (mode === 'group') Composite.remove(engine.world, group);
    if (mode === 'clear') Composite.clear(group);
    step(engine);
    expect(wake.sort()).toEqual([lower.id, upper.id].sort());
    expect(upper.position.y).toBeGreaterThan(y);
    step(engine, 90);
    expect(upper.position.y).toBeGreaterThan(y + 35);
    expect(other.isSleeping).toBe(true);
});

test('removing the static floor wakes the whole stack and adjacent boxes', () => {
    const { engine, floor, base, lower, upper, other } = stack();
    Composite.remove(engine.world, floor);
    step(engine);
    for (const box of [base, lower, upper, other]) expect(box.isSleeping).toBe(false);
});

test('moving the support within the world or removing a sensor leaves the stack asleep', () => {
    const { engine, group, sensor, base, lower, upper } = stack();
    Composite.remove(engine.world, sensor);
    Composite.move(group, base, engine.world);
    step(engine, 5);
    for (const box of [base, lower, upper]) expect(box.isSleeping).toBe(true);
});

test.each(['classic', 'stiff'])('%s retains support contacts for sleeping compound bodies', solver => {
    const engine = Engine.create({ enableSleeping: true, solver });
    const floor = Bodies.rectangle(0, 100, 500, 20, { isStatic: true, sleepThreshold: 0 });
    const base = Body.create({
        parts: [-10, 10].map(x => Bodies.rectangle(x, 70, 20, 40))
    });
    const box = Bodies.rectangle(0, 30, 40, 40);
    Composite.add(engine.world, [floor, base, box]);
    step(engine, 300);
    expect(base.isSleeping && box.isSleeping).toBe(true);
    Composite.remove(engine.world, floor);
    step(engine);
    expect(base.isSleeping || box.isSleeping).toBe(false);
    step(engine, 30);
    expect(box.position.y).toBeGreaterThan(100);
});

test('clearing a sleeping world ends each contact once and drops the removed bodies', () => {
    const { engine } = stack();
    const contacts = engine.pairs.list.slice();
    expect(contacts.length).toBeGreaterThan(0);
    const ended = [];
    Events.on(engine, 'collisionEnd', event => ended.push(...event.pairs));
    Composite.clear(engine.world);
    step(engine, 2);
    expect(ended.map(pair => pair.id)).toEqual(contacts.map(pair => pair.id));
    expect(engine.pairs.list).toHaveLength(0);
    expect(engine.pairs.table).toEqual({});
});

test('a paused world drops an active contact even when the timestamp does not advance', () => {
    const engine = Engine.create();
    Composite.add(engine.world, [Bodies.rectangle(0, 0, 40, 40), Bodies.rectangle(0, 39, 40, 40)]);
    Engine.update(engine, 0);
    expect(engine.pairs.list).toHaveLength(1);
    Composite.clear(engine.world);
    Engine.update(engine, 0);
    expect(engine.pairs.list).toHaveLength(0);
    expect(engine.pairs.collisionEnd).toHaveLength(1);
});
