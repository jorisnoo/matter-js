/**
* The `Matter.Sleeping` module contains methods to manage the sleeping state of bodies.
*
* @class Sleeping
*/

import Body from '../body/Body.js';
import Events from './Events.js';
import Common from './Common.js';

class Sleeping {
    static _motionWakeThreshold = 0.18;
    static _motionSleepThreshold = 0.08;
    static _minBias = 0.9;

    /**
     * Puts bodies to sleep or wakes them up depending on their motion.
     * @method update
     * @param {body[]} bodies
     * @param {number} delta
     */
    static update(bodies, delta) {
        const timeScale = delta / Common._baseDelta,
            motionSleepThreshold = Sleeping._motionSleepThreshold;

        // update bodies sleeping status
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i],
                speed = Body.getSpeed(body),
                angularSpeed = Body.getAngularSpeed(body),
                motion = speed * speed + angularSpeed * angularSpeed;

            // wake up bodies if they have a force applied
            if (body.force.x !== 0 || body.force.y !== 0) {
                Sleeping.set(body, false);
                continue;
            }

            const minMotion = Math.min(body.motion, motion),
                maxMotion = Math.max(body.motion, motion);

            // biased average motion estimation between frames
            body.motion = Sleeping._minBias * minMotion + (1 - Sleeping._minBias) * maxMotion;

            if (body.sleepThreshold > 0 && body.motion < motionSleepThreshold) {
                body.sleepCounter += 1;

                if (body.sleepCounter >= body.sleepThreshold / timeScale) {
                    Sleeping.set(body, true);
                }
            } else if (body.sleepCounter > 0) {
                body.sleepCounter -= 1;
            }
        }
    }

    // Sleeping contacts remain in the pair list even when marked inactive.
    // Compare object identities so moving a body between composites is harmless.
    static _wakeAfterRemoval(bodies, pairs) {
        const remaining = new Set(bodies);
        const pending = new Set();

        for (const pair of pairs) {
            if (pair.isSensor) continue;
            const { parentA, parentB } = pair.collision;
            const a = remaining.has(parentA), b = remaining.has(parentB);
            if (a === b) continue;
            const neighbour = a ? parentA : parentB;
            if (neighbour.isSleeping && !neighbour.isStatic) pending.add(neighbour);
        }

        if (!pending.size) return;

        // Traverse only sleeping dynamic contacts. A shared floor must not
        // carry a wake-up from one resting stack to the next.
        const contacts = new Map();
        const connect = (body, neighbour) => {
            if (!contacts.has(body)) contacts.set(body, []);
            contacts.get(body).push(neighbour);
        };
        for (const pair of pairs) {
            const { parentA, parentB } = pair.collision;
            if (pair.isSensor || parentA.isStatic || parentB.isStatic
                || !parentA.isSleeping || !parentB.isSleeping
                || !remaining.has(parentA) || !remaining.has(parentB)) continue;
            connect(parentA, parentB);
            connect(parentB, parentA);
        }

        // Set iteration visits newly queued neighbours once, including in cycles.
        for (const body of pending) {
            Sleeping.set(body, false);
            for (const neighbour of contacts.get(body) || []) pending.add(neighbour);
        }
    }

    /**
     * Given a set of colliding pairs, wakes the sleeping bodies involved.
     * @method afterCollisions
     * @param {pair[]} pairs
     */
    static afterCollisions(pairs) {
        const motionSleepThreshold = Sleeping._motionSleepThreshold;

        // wake up bodies involved in collisions
        for (let i = 0; i < pairs.length; i++) {
            const pair = pairs[i];

            // don't wake inactive pairs
            if (!pair.isActive)
                continue;

            const collision = pair.collision,
                bodyA = collision.bodyA.parent,
                bodyB = collision.bodyB.parent;

            // don't wake if at least one body is static
            if ((bodyA.isSleeping && bodyB.isSleeping) || bodyA.isStatic || bodyB.isStatic)
                continue;

            if (bodyA.isSleeping || bodyB.isSleeping) {
                const sleepingBody = (bodyA.isSleeping && !bodyA.isStatic) ? bodyA : bodyB,
                    movingBody = sleepingBody === bodyA ? bodyB : bodyA;

                if (!sleepingBody.isStatic && movingBody.motion > motionSleepThreshold) {
                    Sleeping.set(sleepingBody, false);
                }
            }
        }
    }

    /**
     * Set a body as sleeping or awake.
     * @method set
     * @param {body} body
     * @param {boolean} isSleeping
     */
    static set(body, isSleeping) {
        const wasSleeping = body.isSleeping;

        if (isSleeping) {
            body.isSleeping = true;
            body.sleepCounter = body.sleepThreshold;

            body.positionImpulse.x = 0;
            body.positionImpulse.y = 0;

            body.positionPrev.x = body.position.x;
            body.positionPrev.y = body.position.y;

            body.anglePrev = body.angle;
            body.speed = 0;
            body.angularSpeed = 0;
            body.motion = 0;

            if (!wasSleeping) {
                Events.trigger(body, 'sleepStart');
            }
        } else {
            body.isSleeping = false;
            body.sleepCounter = 0;

            if (wasSleeping) {
                Events.trigger(body, 'sleepEnd');
            }
        }
    }
}

export default Sleeping;
