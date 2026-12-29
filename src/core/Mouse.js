/**
* The `Matter.Mouse` module contains methods for creating and manipulating mouse inputs.
*
* @class Mouse
*/

import Common from './Common.js';

const _windowListeners = new WeakMap();

class Mouse {

    /**
     * Creates a mouse input.
     * @param {HTMLElement} element
     */
    constructor(element) {
        if (!element) {
            Common.log('Mouse.create: element was undefined, defaulting to document.body', 'warn');
        }

        this.element = null;
        this.absolute = { x: 0, y: 0 };
        this.position = { x: 0, y: 0 };
        this.mousedownPosition = { x: 0, y: 0 };
        this.mouseupPosition = { x: 0, y: 0 };
        this.offset = { x: 0, y: 0 };
        this.scale = { x: 1, y: 1 };
        this.wheelDelta = 0;
        this.button = -1;

        this.sourceEvents = {
            mousemove: null,
            mousedown: null,
            mouseup: null,
            mousewheel: null
        };

        const mouse = this;

        this.mousemove = function(event) {
            const position = Mouse._getRelativeMousePosition(event, mouse.element, mouse.pixelRatio),
                touches = event.changedTouches;

            if (touches) {
                mouse.button = 0;
                if (event.cancelable !== false) {
                    event.preventDefault();
                }
            } else if (mouse.button !== -1 && event.isTrusted && event.buttons === 0) {
                mouse.button = -1;
            }

            mouse.absolute.x = position.x;
            mouse.absolute.y = position.y;
            mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
            mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
            mouse.sourceEvents.mousemove = event;
        };

        this.mousedown = function(event) {
            const position = Mouse._getRelativeMousePosition(event, mouse.element, mouse.pixelRatio),
                touches = event.changedTouches;

            if (touches) {
                mouse.button = 0;
                if (event.cancelable !== false) {
                    event.preventDefault();
                }
            } else {
                mouse.button = event.button;
            }

            mouse.absolute.x = position.x;
            mouse.absolute.y = position.y;
            mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
            mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
            mouse.mousedownPosition.x = mouse.position.x;
            mouse.mousedownPosition.y = mouse.position.y;
            mouse.sourceEvents.mousedown = event;
        };

        this.mouseup = function(event) {
            const touches = event.changedTouches;

            if (touches && event.cancelable !== false) {
                event.preventDefault();
            }

            mouse.button = -1;

            const hasPosition = touches
                ? touches.length > 0
                : typeof event.pageX === 'number' && typeof event.pageY === 'number';

            if (hasPosition) {
                const position = Mouse._getRelativeMousePosition(event, mouse.element, mouse.pixelRatio);
                mouse.absolute.x = position.x;
                mouse.absolute.y = position.y;
                mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
                mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
                mouse.mouseupPosition.x = mouse.position.x;
                mouse.mouseupPosition.y = mouse.position.y;
            }

            mouse.sourceEvents.mouseup = event;
        };

        this.mousewheel = function(event) {
            mouse.wheelDelta = Math.max(-1, Math.min(1, event.wheelDelta || -event.detail));
            event.preventDefault();
            mouse.sourceEvents.mousewheel = event;
        };

        Mouse.setElement(this, element || document.body);
    }

    /**
     * Creates a mouse input.
     * @method create
     * @param {HTMLElement} element
     * @return {mouse} A new mouse
     */
    static create(element) {
        return new Mouse(element);
    }

    /**
     * Sets the element the mouse is bound to (and relative to).
     * @method setElement
     * @param {mouse} mouse
     * @param {HTMLElement} element
     */
    static setElement(mouse, element) {
        const previous = mouse.element;
        const previousWindowState = _windowListeners.get(mouse);
        if (previous && previous !== element) {
            previous.removeEventListener('mousemove', mouse.mousemove);
            previous.removeEventListener('mousedown', mouse.mousedown);
            previous.removeEventListener('mouseup', mouse.mouseup);
            previous.removeEventListener('wheel', mouse.mousewheel);
            previous.removeEventListener('touchmove', mouse.mousemove);
            previous.removeEventListener('touchstart', mouse.mousedown);
            previous.removeEventListener('touchend', mouse.mouseup);
            previous.removeEventListener('touchcancel', mouse.mouseup);
            if (previousWindowState && previousWindowState.target
                && typeof previousWindowState.target.removeEventListener === 'function') {
                previousWindowState.target.removeEventListener('mouseup', previousWindowState.mouseup);
                previousWindowState.target.removeEventListener('blur', previousWindowState.blur);
            }
            Mouse.clearSourceEvents(mouse);
            mouse.button = -1;
        }

        mouse.element = element;
        const pixelRatio = Number(element.getAttribute('data-pixel-ratio'));
        mouse.pixelRatio = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;

        element.addEventListener('mousemove', mouse.mousemove, { passive: true });
        element.addEventListener('mousedown', mouse.mousedown, { passive: true });
        element.addEventListener('mouseup', mouse.mouseup, { passive: true });

        element.addEventListener('wheel', mouse.mousewheel, { passive: false });

        element.addEventListener('touchmove', mouse.mousemove, { passive: false });
        element.addEventListener('touchstart', mouse.mousedown, { passive: false });
        element.addEventListener('touchend', mouse.mouseup, { passive: false });
        element.addEventListener('touchcancel', mouse.mouseup, { passive: false });

        const targetWindow = (element.ownerDocument && element.ownerDocument.defaultView)
            || (typeof window !== 'undefined' ? window : null);

        const windowState = previousWindowState || {
            target: null,
            mouseup: function(event) {
                if (mouse.button !== -1) {
                    mouse.mouseup(event);
                }
            },
            blur: function() {
                if (mouse.button !== -1) {
                    mouse.button = -1;
                }
            }
        };

        if (previousWindowState && previousWindowState.target && previousWindowState.target !== targetWindow
            && typeof previousWindowState.target.removeEventListener === 'function') {
            previousWindowState.target.removeEventListener('mouseup', windowState.mouseup);
            previousWindowState.target.removeEventListener('blur', windowState.blur);
        }

        if (targetWindow && typeof targetWindow.addEventListener === 'function') {
            if (targetWindow !== element) {
                targetWindow.addEventListener('mouseup', windowState.mouseup, { passive: true });
            }
            targetWindow.addEventListener('blur', windowState.blur);
            windowState.target = targetWindow;
        } else {
            windowState.target = null;
        }

        _windowListeners.set(mouse, windowState);
    }

    /**
     * Clears all captured source events.
     * @method clearSourceEvents
     * @param {mouse} mouse
     */
    static clearSourceEvents(mouse) {
        mouse.sourceEvents.mousemove = null;
        mouse.sourceEvents.mousedown = null;
        mouse.sourceEvents.mouseup = null;
        mouse.sourceEvents.mousewheel = null;
        mouse.wheelDelta = 0;
    }

    /**
     * Sets the mouse position offset.
     * @method setOffset
     * @param {mouse} mouse
     * @param {vector} offset
     */
    static setOffset(mouse, offset) {
        mouse.offset.x = offset.x;
        mouse.offset.y = offset.y;
        mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
        mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
    }

    /**
     * Sets the mouse position scale.
     * @method setScale
     * @param {mouse} mouse
     * @param {vector} scale
     */
    static setScale(mouse, scale) {
        mouse.scale.x = scale.x;
        mouse.scale.y = scale.y;
        mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
        mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
    }

    /**
     * Gets the mouse position relative to an element given a screen pixel ratio.
     * @method _getRelativeMousePosition
     * @private
     * @param {} event
     * @param {} element
     * @param {number} pixelRatio
     * @return {}
     */
    static _getRelativeMousePosition(event, element, pixelRatio) {
        const elementBounds = element.getBoundingClientRect(),
            rootNode = (document.documentElement || document.body.parentNode || document.body),
            scrollX = (window.pageXOffset !== undefined) ? window.pageXOffset : rootNode.scrollLeft,
            scrollY = (window.pageYOffset !== undefined) ? window.pageYOffset : rootNode.scrollTop,
            touches = event.changedTouches;
        let x, y;

        if (touches) {
            x = touches[0].pageX - elementBounds.left - scrollX;
            y = touches[0].pageY - elementBounds.top - scrollY;
        } else {
            x = event.pageX - elementBounds.left - scrollX;
            y = event.pageY - elementBounds.top - scrollY;
        }

        return {
            x: x / (element.clientWidth / (element.width || element.clientWidth) * pixelRatio),
            y: y / (element.clientHeight / (element.height || element.clientHeight) * pixelRatio)
        };
    }
}

export default Mouse;
