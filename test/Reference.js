// Only patch the uncached npm release. Never use the fork to compute its own
// expected results. See CONTRIBUTING.md for the upstream changes covered here.
export function applyReferenceCorrections(Matter, name) {
    // For the removal example, independently compute the connected group
    // of sleepers by scanning contacts until no more can wake (#1364).
    // The engine uses a contact graph instead, to avoid repeated passes.
    if (name === 'remove') {
        Matter.before('Engine.update', engine => {
            if (!engine.enableSleeping || !engine.world.isModified) return;
            const remaining = new Set(Matter.Composite.allBodies(engine.world));
            const wake = new Set();
            let size;
            do {
                size = wake.size;
                for (const pair of engine.pairs.list) {
                    if (pair.isSensor) continue;
                    const { parentA: a, parentB: b } = pair.collision;
                    if (a.isSleeping && !a.isStatic && (!remaining.has(b) || wake.has(b))) wake.add(a);
                    if (b.isSleeping && !b.isStatic && (!remaining.has(a) || wake.has(a))) wake.add(b);
                }
            } while (size !== wake.size);
            for (const body of wake) {
                if (remaining.has(body)) Matter.Sleeping.set(body, false);
            }
        });
    }

    // Upstream 2ad61a4 changed the source but not build/matter.js.
    // Recalculate only the inertia on this uncached reference instance.
    const totalProperties = Matter.Body._totalProperties;
    Matter.Body._totalProperties = (body) => {
        const properties = totalProperties(body);
        properties.inertia = 0;
        for (let i = body.parts.length === 1 ? 0 : 1; i < body.parts.length; i++) {
            const part = body.parts[i];
            properties.inertia += part.inertia + part.mass * Math.pow(
                Matter.Vector.magnitude(Matter.Vector.sub(part.position, properties.centre)), 2);
        }
        return properties;
    };

    // liabru/matter-js#1370. Generate the reference arcs from the edge
    // normals and tangent intersections, using only upstream vector math.
    const { Vector, Common } = Matter;
    Matter.Vertices.chamfer = (vertices, radius = 8, quality = -1, min = 2, max = 14) => {
        const normals = vertices.map((v, i) => {
            const next = vertices[(i + 1) % vertices.length];
            return Vector.normalise({ x: next.y - v.y, y: v.x - next.x });
        });
        return vertices.flatMap((v, i) => {
            const r = Array.isArray(radius) ? radius[i] ?? radius.at(-1) : radius;
            if (!r) return [v];
            const a = normals.at(i - 1), b = normals[i];
            const bisector = Vector.normalise(Vector.mult(Vector.add(a, b), 0.5));
            const turn = Math.acos(Common.clamp(Vector.dot(a, b), -1, 1));
            const centre = Vector.sub(v, Vector.mult(bisector, r / Math.cos(turn / 2)));
            const q = Common.clamp(quality === -1 ? r ** 0.32 * 1.75 : quality, min, max);
            const n = Math.ceil(q % 2 === 1 ? q + 1 : q);
            const step = turn / n;
            const axis = Vector.mult(a, r / Math.cos(step / 2));
            return Array.from({ length: n }, (_, j) =>
                Vector.add(centre, Vector.rotate(axis, (j + 0.5) * step)));
        });
    };
}
