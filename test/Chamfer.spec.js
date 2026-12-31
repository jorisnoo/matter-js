import { expect, test } from 'vitest';
import { Bodies, Composite, Engine, Vertices } from '../src/module/index.js';

test.each([1, 4, undefined])('straight edges stay aligned with quality %s', quality => {
    const body = Bodies.rectangle(0, 0, 100, 40, { chamfer: { radius: 5, quality } });
    const vs = body.vertices;
    const n = vs.length / 4;
    expect(vs[n - 1].y).toBeCloseTo(-20, 10);
    expect(vs[n].y).toBeCloseTo(-20, 10);
    expect(vs[n * 2 - 1].x).toBeCloseTo(50, 10);
    expect(vs[n * 2].x).toBeCloseTo(50, 10);
    expect(Vertices.isConvex(vs)).toBe(true);
});

test('half-height rounding keeps pills convex with distinct vertices', () => {
    for (const height of [5.5, 13, 20]) {
        const { vertices } = Bodies.rectangle(0, 0, 50, height, { chamfer: { radius: height / 2 } });
        expect(Vertices.isConvex(vertices)).toBe(true);
        for (const [i, a] of vertices.entries()) {
            const b = vertices[(i + 1) % vertices.length];
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.001);
        }
    }
});

test('a frictionless box on a rounded level platform does not drift sideways', () => {
    const engine = Engine.create();
    const platform = Bodies.rectangle(0, 100, 100, 40, { chamfer: { radius: 5 }, isStatic: true });
    const box = Bodies.rectangle(0, 70, 20, 20, { friction: 0, frictionAir: 0 });
    Composite.add(engine.world, [box, platform]);
    for (let i = 0; i < 180; i++) Engine.update(engine, 1000 / 60);
    expect(box.position.x).toBeCloseTo(0, 8);
    expect(box.position.y).toBeCloseTo(70, 0);
});

test('shape factories accept shared, frozen rounding options', () => {
    const options = Object.freeze({ chamfer: { radius: 3 }, friction: 0.2 });
    for (const create of [
        () => Bodies.rectangle(0, 0, 60, 40, options),
        () => Bodies.trapezoid(0, 0, 60, 40, 0.3, options),
        () => Bodies.polygon(0, 0, 6, 40, options)
    ]) {
        const body = create();
        expect(body.friction).toBe(0.2);
        expect(body.vertices.length).toBeGreaterThan(6);
        expect(create().vertices.length).toBe(body.vertices.length);
    }
});
