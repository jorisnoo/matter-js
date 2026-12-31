import { importUncached, requireUncached, serialize, smoothExp } from './TestTools.js';

const consoleOriginal = global.console;
const DateOriginal = global.Date;
const performanceDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'performance');

let Examples;
const getExamples = async () => {
    if (!Examples) {
        Examples = await import('../examples/index.js');
    }
    return Examples;
};

const runExample = async (options) => {
    const {
        Matter,
        logs,
        frameCallbacks
    } = await prepareEnvironment(options);

    let memoryDeltaAverage = 0;
    let timeDeltaAverage = 0;
    let overlapTotal = 0;
    let overlapCount = 0;
    let i;
    let j;

    try {
        let runner;
        let engine;
        let render;
        let extrinsicCapture;

        const pairOverlap = (pair) => {
            const collision = Matter.Collision.collides(pair.bodyA, pair.bodyB);
            return collision ? Math.max(collision.depth - pair.slop, 0) : -1;
        };

        for (i = 0; i < options.repeats; i += 1) {
            if (global.gc) {
                global.gc();
            }

            const Examples = await getExamples();
            const example = Examples[options.name]();

            runner = example.runner;
            engine = example.engine;
            render = example.render;

            for (j = 0; j < options.updates; j += 1) {
                const time = j * runner.delta;
                const callbackCount = frameCallbacks.length;

                global.timeNow = time;

                for (let p = 0; p < callbackCount; p += 1) {
                    const frameCallback = frameCallbacks.shift();
                    const memoryBefore = process.memoryUsage().heapUsed;
                    const timeBefore = process.hrtime();

                    frameCallback(time);

                    const timeDuration = process.hrtime(timeBefore);
                    const timeDelta = timeDuration[0] * 1e9 + timeDuration[1];
                    const memoryAfter = process.memoryUsage().heapUsed;
                    const memoryDelta = Math.max(memoryAfter - memoryBefore, 0);

                    memoryDeltaAverage = smoothExp(memoryDeltaAverage, memoryDelta);
                    timeDeltaAverage = smoothExp(timeDeltaAverage, timeDelta);
                }

                let overlapTotalUpdate = 0;
                let overlapCountUpdate = 0;

                const pairsList = engine.pairs.list;
                const pairsListLength = engine.pairs.list.length;

                for (let p = 0; p < pairsListLength; p += 1) {
                    const pair = pairsList[p];

                    if (pair.isActive && !pair.isSensor){
                        const overlap = pairOverlap(pair);

                        if (overlap >= 0) {
                            overlapTotalUpdate += overlap;
                            overlapCountUpdate += 1;
                        }
                    }
                }

                if (overlapCountUpdate > 0) {
                    overlapTotal += overlapTotalUpdate / overlapCountUpdate;
                    overlapCount += 1;
                }

                if (!extrinsicCapture && engine.timing.timestamp >= 1000) {
                    extrinsicCapture = captureExtrinsics(engine, Matter);
                    extrinsicCapture.updates = j;
                }
            }
        }

        resetEnvironment();

        return {
            name: options.name,
            duration: timeDeltaAverage,
            memory: memoryDeltaAverage,
            overlap: overlapTotal / (overlapCount || 1),
            extrinsic: extrinsicCapture,
            intrinsic: captureIntrinsics(engine, Matter),
            state: captureState(engine, runner, render),
            logs
        };

    } catch (err) {
        err.message = `On example '${options.name}' update ${j}:\n\n  ${err.message}`;
        throw err;
    }
};

const prepareMatter = async (options) => {
    // Keep the published 0.20.0 reference independent of the fork under test.
    const MatterExports = options.useDev
        ? await importUncached('../build/matter.dev.js')
        : requireUncached('matter-js-upstream');
    const Matter = MatterExports.default || MatterExports;

    if (Matter.Common._nextId !== 0) {
        throw 'Matter instance has already been used.';
    }

    if (!options.useDev) {
        // For the removal example, independently compute the connected group
        // of sleepers by scanning contacts until no more can wake (#1364).
        // The engine uses a contact graph instead, to avoid repeated passes.
        if (options.name === 'remove') {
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
    }

    Matter.Common.info = Matter.Common.warn = Matter.Common.log;

    if (options.stableSort) {
        if (Matter.Collision) {
            const MatterCollisionCollides = Matter.Collision.collides;
            Matter.Collision.collides = function(bodyA, bodyB, pairs) {
                const _bodyA = bodyA.id < bodyB.id ? bodyA : bodyB;
                const _bodyB = bodyA.id < bodyB.id ? bodyB : bodyA;
                return MatterCollisionCollides(_bodyA, _bodyB, pairs);
            };
        } else {
            const MatterSATCollides = Matter.SAT.collides;
            Matter.SAT.collides = function(bodyA, bodyB, previousCollision, pairActive) {
                const _bodyA = bodyA.id < bodyB.id ? bodyA : bodyB;
                const _bodyB = bodyA.id < bodyB.id ? bodyB : bodyA;
                return MatterSATCollides(_bodyA, _bodyB, previousCollision, pairActive);
            };
        }

        Matter.after('Detector.collisions', function() { this.sort(collisionCompareId); });
        Matter.after('Composite.allBodies', function() { sortById(this); });
        Matter.after('Composite.allConstraints', function() { sortById(this); });
        Matter.after('Composite.allComposites', function() { sortById(this); });

        Matter.before('Pairs.update', function(pairs) {
            pairs.list.sort((pairA, pairB) => collisionCompareId(pairA.collision, pairB.collision));
        });

        Matter.after('Pairs.update', function(pairs) {
            pairs.list.sort((pairA, pairB) => collisionCompareId(pairA.collision, pairB.collision));
        });
    }

    if (options.jitter) {
        Matter.after('Body.create', function() {
            Matter.Body.applyForce(this, this.position, {
                x: Math.cos(this.id * this.id) * options.jitter * this.mass,
                y: Math.sin(this.id * this.id) * options.jitter * this.mass
            });
        });
    }

    return Matter;
};

const prepareEnvironment = async (options) => {
    const logs = [];
    const frameCallbacks = [];

    global.document = global.window = {
        performance: {},
        addEventListener: () => {},
        requestAnimationFrame: callback => {
            frameCallbacks.push(callback);
            return frameCallbacks.length;
        },
        createElement: () => ({
            parentNode: {},
            width: 800,
            height: 600,
            style: {},
            addEventListener: () => {},
            setAttribute: () => {},
            getAttribute: name => ({
                'data-pixel-ratio': '1'
            }[name]),
            getContext: () => new Proxy({}, {
                get() { return () => {}; }
            })
        })
    };

    global.document.body = global.document.createElement();

    global.Image = function Image() { };

    global.console = {
        log: (...args) => {
            logs.push(args.join(' '));
        }
    };

    global.Math.random = () => {
        throw new Error("Math.random was called during tests, output can not be compared.");
    };

    global.timeNow = 0;

    global.window.performance.now = () => global.timeNow;

    // the ESM build reads the global performance clock rather than window.performance
    Object.defineProperty(globalThis, 'performance', {
        value: global.window.performance,
        configurable: true,
        writable: true
    });

    global.Date = function() {
        this.toString = () => global.timeNow.toString();
        this.valueOf = () => global.timeNow;
    };

    global.Date.now = () => global.timeNow;

    const Matter = await prepareMatter(options);
    global.Matter = Matter;

    return {
        Matter,
        logs,
        frameCallbacks
    };
};

const resetEnvironment = () => {
    global.console = consoleOriginal;
    global.Date = DateOriginal;
    Object.defineProperty(globalThis, 'performance', performanceDescriptor);
    global.window = undefined;
    global.document = undefined;
    global.Matter = undefined;
};

const captureExtrinsics = ({ world }, Matter) => ({
    bodies: Matter.Composite.allBodies(world).reduce((bodies, body) => {
        bodies[body.id] = {
            position: { x: body.position.x, y: body.position.y },
            vertices: body.vertices.map(vertex => ({ x: vertex.x, y: vertex.y }))
        };

        return bodies;
    }, {})
});

const captureIntrinsics = ({ world, timing }, Matter) => serialize({
    engine: {
        timing: {
            timeScale: timing.timeScale,
            timestamp: timing.timestamp
        }
    },
    bodies: Matter.Composite.allBodies(world).reduce((bodies, body) => {
        bodies[body.id] = body;
        return bodies;
    }, {}),
    constraints: Matter.Composite.allConstraints(world).reduce((constraints, constraint) => {
        constraints[constraint.id] = constraint;
        return constraints;
    }, {}),
    composites: Matter.Composite.allComposites(world).reduce((composites, composite) => {
        composites[composite.id] = {
            bodies: Matter.Composite.allBodies(composite).map(body => body.id),
            constraints: Matter.Composite.allConstraints(composite).map(constraint => constraint.id),
            composites: Matter.Composite.allComposites(composite).map(composite => composite.id)
        };
        return composites;
    }, {})
}, (key) => !Number.isInteger(parseInt(key)) && !intrinsicProperties.includes(key));

const captureState = (engine, runner, render, excludeKeys=excludeStateProperties) => (
    serialize({ engine, runner, render }, (key) => excludeKeys.includes(key))
);

const intrinsicProperties = [
    // Composite
    'bodies', 'constraints', 'composites',

    // Common
    'id', 'label',

    // Constraint
    'angularStiffness', 'bodyA', 'bodyB', 'damping', 'length', 'stiffness',

    // Body
    'area', 'collisionFilter', 'category', 'mask', 'group', 'density', 'friction',
    'frictionAir', 'frictionStatic', 'inertia', 'inverseInertia', 'inverseMass',
    'isSensor', 'isSleeping', 'isStatic', 'mass', 'parent', 'parts', 'restitution',
    'sleepThreshold', 'slop', 'timeScale',

    // Composite
    'bodies', 'constraints', 'composites'
];

const extrinsicProperties = [
    'axes',
    'vertices',
    'bounds',
    'angle',
    'anglePrev',
    'angularVelocity',
    'angularSpeed',
    'speed',
    'velocity',
    'position',
    'positionPrev',
    'motion',
    'sleepCounter',
    'positionImpulse'
];

const excludeStateProperties = [
    'cache',
    'grid',
    'context',
    'broadphase',
    'metrics',
    'controller',
    'detector',
    'pairs',
    'lastElapsed',
    'deltaHistory',
    'elapsedHistory',
    'engineDeltaHistory',
    'engineElapsedHistory',
    'timestampElapsedHistory',
].concat(extrinsicProperties);

const collisionId = (collision) =>
    Math.min(collision.bodyA.id, collision.bodyB.id) + Math.max(collision.bodyA.id, collision.bodyB.id) * 10000;

const collisionCompareId = (collisionA, collisionB) => collisionId(collisionA) - collisionId(collisionB);

const sortById = (objs) => objs.sort((objA, objB) => objA.id - objB.id);

export { runExample };
