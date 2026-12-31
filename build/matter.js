/*! matter-js 1.1.2 by @liabru
 * http://brm.io/matter-js/
 * License MIT
 *
 * The MIT License (MIT)
 * 
 * Copyright (c) Liam Brummitt and contributors.
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", {
	value,
	configurable: true
});

// src/core/Common.js
/**
* The `Matter.Common` module contains utility functions that are common to all modules.
*
* @class Common
*/
var isReservedKey = (key) => key === "__proto__" || key === "constructor" || key === "prototype";
var isPlainObject = (value) => {
	if (value === null || typeof value !== "object") return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === null || prototype === Object.prototype;
};
var pathParts = (path, begin, end) => {
	const parts = path.split(".").slice(begin, end);
	if (parts.some(isReservedKey)) throw new TypeError("Reserved property in path");
	return parts;
};
var Common = class Common {
	static _baseDelta = 1e3 / 60;
	static _nextId = 0;
	static _seed = 0;
	static _warnedOnce = {};
	static _decomp = null;
	/**
	* The console logging level to use, where each level includes all levels above and excludes the levels below.
	* The default level is 'debug' which shows all console messages.
	*
	* Possible level values are:
	* - 0 = None
	* - 1 = Debug
	* - 2 = Info
	* - 3 = Warn
	* - 4 = Error
	* @static
	* @property logLevel
	* @type {Number}
	* @default 1
	*/
	static logLevel = 1;
	/**
	* Extends the object in the first argument using the object in the second argument.
	* @method extend
	* @param {} obj
	* @param {boolean} deep
	* @return {} obj extended
	*/
	static extend(obj, deep, ...rest) {
		let sources;
		let deepClone;
		if (typeof deep === "boolean") {
			deepClone = deep;
			sources = rest;
		} else {
			deepClone = true;
			sources = [deep, ...rest];
		}
		for (let i = 0; i < sources.length; i++) {
			const source = sources[i];
			if (source) for (const prop in source) {
				if (!Object.hasOwn(source, prop) || isReservedKey(prop)) continue;
				const value = source[prop];
				if (deepClone && isPlainObject(value)) {
					const target = Object.hasOwn(obj, prop) ? obj[prop] : void 0;
					if (!target || isPlainObject(target)) {
						obj[prop] = Common.extend(target || {}, true, value);
						continue;
					}
				}
				obj[prop] = value;
			}
		}
		return obj;
	}
	/**
	* Creates a new clone of the object, if deep is true references will also be cloned.
	* @method clone
	* @param {} obj
	* @param {bool} deep
	* @return {} obj cloned
	*/
	static clone(obj, deep) {
		return Common.extend({}, deep, obj);
	}
	/**
	* Gets a value from `base` relative to the `path` string.
	* @method get
	* @param {} obj The base object
	* @param {string} path The path relative to `base`, e.g. 'Foo.Bar.baz'
	* @param {number} [begin] Path slice begin
	* @param {number} [end] Path slice end
	* @return {} The object at the given path
	*/
	static get(obj, path, begin, end) {
		path = pathParts(path, begin, end);
		for (let i = 0; i < path.length; i += 1) {
			if (!Object.hasOwn(obj, path[i])) return void 0;
			obj = obj[path[i]];
		}
		return obj;
	}
	/**
	* Sets a value on `base` relative to the given `path` string.
	* @method set
	* @param {} obj The base object
	* @param {string} path The path relative to `base`, e.g. 'Foo.Bar.baz'
	* @param {} val The value to set
	* @param {number} [begin] Path slice begin
	* @param {number} [end] Path slice end
	* @return {} Pass through `val` for chaining
	*/
	static set(obj, path, val, begin, end) {
		const parts = pathParts(path, begin, end);
		if (!parts.length) throw new TypeError("Empty property path");
		for (let i = 0; i < parts.length - 1; i++) {
			if (!Object.hasOwn(obj, parts[i])) throw new TypeError("Missing own property in path");
			obj = obj[parts[i]];
		}
		obj[parts[parts.length - 1]] = val;
		return val;
	}
	/**
	* Shuffles the given array in-place.
	* The function uses a seeded random generator.
	* @method shuffle
	* @param {array} array
	* @return {array} array shuffled randomly
	*/
	static shuffle(array) {
		for (let i = array.length - 1; i > 0; i--) {
			const j = Math.floor(Common.random() * (i + 1));
			const temp = array[i];
			array[i] = array[j];
			array[j] = temp;
		}
		return array;
	}
	/**
	* Randomly chooses a value from a list with equal probability.
	* The function uses a seeded random generator.
	* @method choose
	* @param {array} choices
	* @return {object} A random choice object from the array
	*/
	static choose(choices) {
		return choices[Math.floor(Common.random() * choices.length)];
	}
	/**
	* Returns true if the object is a HTMLElement, otherwise false.
	* @method isElement
	* @param {object} obj
	* @return {boolean} True if the object is a HTMLElement, otherwise false
	*/
	static isElement(obj) {
		if (typeof HTMLElement !== "undefined") return obj instanceof HTMLElement;
		return !!(obj && obj.nodeType && obj.nodeName);
	}
	/**
	* Returns the given value clamped between a minimum and maximum value.
	* @method clamp
	* @param {number} value
	* @param {number} min
	* @param {number} max
	* @return {number} The value clamped between min and max inclusive
	*/
	static clamp(value, min, max) {
		if (value < min) return min;
		if (value > max) return max;
		return value;
	}
	/**
	* Returns the sign of the given value.
	* @method sign
	* @param {number} value
	* @return {number} -1 if negative, +1 if 0 or positive
	*/
	static sign(value) {
		return value < 0 ? -1 : 1;
	}
	/**
	* Returns the current timestamp since the time origin (e.g. from page load).
	* The result is in milliseconds and will use high-resolution timing if available.
	* @method now
	* @return {number} the current timestamp in milliseconds
	*/
	static now() {
		if (typeof performance !== "undefined" && performance.now) return performance.now();
		return Date.now();
	}
	/**
	* Returns a random value between a minimum and a maximum value inclusive.
	* The function uses a seeded random generator.
	* @method random
	* @param {number} min
	* @param {number} max
	* @return {number} A random number between min and max inclusive
	*/
	static random(min = 0, max = 1) {
		return min + Common._seededRandom() * (max - min);
	}
	static _seededRandom() {
		Common._seed = (Common._seed * 9301 + 49297) % 233280;
		return Common._seed / 233280;
	}
	/**
	* Shows a `console.log` message only if the current `Common.logLevel` allows it.
	* The message will be prefixed with 'matter-js' to make it easily identifiable.
	* @method log
	* @param ...objs {} The objects to log.
	*/
	static log(...args) {
		if (console && Common.logLevel > 0 && Common.logLevel <= 3) console.log("matter-js:", ...args);
	}
	/**
	* Shows a `console.info` message only if the current `Common.logLevel` allows it.
	* The message will be prefixed with 'matter-js' to make it easily identifiable.
	* @method info
	* @param ...objs {} The objects to log.
	*/
	static info(...args) {
		if (console && Common.logLevel > 0 && Common.logLevel <= 2) console.info("matter-js:", ...args);
	}
	/**
	* Shows a `console.warn` message only if the current `Common.logLevel` allows it.
	* The message will be prefixed with 'matter-js' to make it easily identifiable.
	* @method warn
	* @param ...objs {} The objects to log.
	*/
	static warn(...args) {
		if (console && Common.logLevel > 0 && Common.logLevel <= 3) console.warn("matter-js:", ...args);
	}
	/**
	* Uses `Common.warn` to log the given message one time only.
	* @method warnOnce
	* @param ...objs {} The objects to log.
	*/
	static warnOnce(...args) {
		const message = args.join(" ");
		if (!Common._warnedOnce[message]) {
			Common.warn(message);
			Common._warnedOnce[message] = true;
		}
	}
	/**
	* Shows a deprecated console warning when the function on the given object is called.
	* The target function will be replaced with a new function that first shows the warning
	* and then calls the original function.
	* @method deprecated
	* @param {object} obj The object or module
	* @param {string} name The property name of the function on obj
	* @param {string} warning The one-time message to show if the function is called
	*/
	static deprecated(obj, prop, warning) {
		obj[prop] = Common.chain(function() {
			Common.warnOnce("🔅 deprecated 🔅", warning);
		}, obj[prop]);
	}
	/**
	* Returns the next unique sequential ID.
	* @method nextId
	* @return {Number} Unique sequential ID
	*/
	static nextId() {
		return Common._nextId++;
	}
	/**
	* Takes a directed graph and returns the partially ordered set of vertices in topological order.
	* Circular dependencies are allowed.
	* @method topologicalSort
	* @param {object} graph
	* @return {array} Partially ordered set of vertices in topological order.
	*/
	static topologicalSort(graph) {
		const result = [];
		const visited = [];
		const temp = [];
		for (const node in graph) if (!visited[node] && !temp[node]) Common._topologicalSort(node, visited, temp, graph, result);
		return result;
	}
	static _topologicalSort(node, visited, temp, graph, result) {
		const neighbors = graph[node] || [];
		temp[node] = true;
		for (let i = 0; i < neighbors.length; i += 1) {
			const neighbor = neighbors[i];
			if (temp[neighbor]) continue;
			if (!visited[neighbor]) Common._topologicalSort(neighbor, visited, temp, graph, result);
		}
		temp[node] = false;
		visited[node] = true;
		result.push(node);
	}
	/**
	* Takes _n_ functions as arguments and returns a new function that calls them in order.
	* The arguments applied when calling the new function will also be applied to every function passed.
	* The value of `this` refers to the last value returned in the chain that was not `undefined`.
	* Therefore if a passed function does not return a value, the previously returned value is maintained.
	* After all passed functions have been called the new function returns the last returned value (if any).
	* If any of the passed functions are a chain, then the chain will be flattened.
	* @method chain
	* @param ...funcs {function} The functions to chain.
	* @return {function} A new function that calls the passed functions in order.
	*/
	static chain(...chainArgs) {
		const funcs = [];
		for (let i = 0; i < chainArgs.length; i += 1) {
			const func = chainArgs[i];
			if (func._chained) funcs.push(...func._chained);
			else funcs.push(func);
		}
		const chain = function(...args) {
			let lastResult;
			for (let i = 0; i < funcs.length; i += 1) {
				const result = funcs[i].apply(lastResult, args);
				if (typeof result !== "undefined") lastResult = result;
			}
			return lastResult;
		};
		chain._chained = funcs;
		return chain;
	}
	/**
	* Chains a function to excute before the original function on the given `path` relative to `base`.
	* See also docs for `Common.chain`.
	* @method chainPathBefore
	* @param {} base The base object
	* @param {string} path The path relative to `base`
	* @param {function} func The function to chain before the original
	* @return {function} The chained function that replaced the original
	*/
	static chainPathBefore(base, path, func) {
		return Common.set(base, path, Common.chain(func, Common.get(base, path)));
	}
	/**
	* Chains a function to excute after the original function on the given `path` relative to `base`.
	* See also docs for `Common.chain`.
	* @method chainPathAfter
	* @param {} base The base object
	* @param {string} path The path relative to `base`
	* @param {function} func The function to chain after the original
	* @return {function} The chained function that replaced the original
	*/
	static chainPathAfter(base, path, func) {
		return Common.set(base, path, Common.chain(Common.get(base, path), func));
	}
	/**
	* Provide the [poly-decomp](https://github.com/schteppe/poly-decomp.js) library module to enable
	* concave vertex decomposition support when using `Bodies.fromVertices` e.g. `Common.setDecomp(require('poly-decomp'))`.
	* @method setDecomp
	* @param {} decomp The [poly-decomp](https://github.com/schteppe/poly-decomp.js) library module.
	*/
	static setDecomp(decomp) {
		Common._decomp = decomp;
	}
	/**
	* Returns the [poly-decomp](https://github.com/schteppe/poly-decomp.js) library module provided through `Common.setDecomp`,
	* otherwise returns the global `decomp` if set.
	* @method getDecomp
	* @return {} The [poly-decomp](https://github.com/schteppe/poly-decomp.js) library module if provided.
	*/
	static getDecomp() {
		let decomp = Common._decomp;
		try {
			if (!decomp && typeof window !== "undefined") decomp = window.decomp;
			if (!decomp && typeof global !== "undefined") decomp = global.decomp;
		} catch (e) {
			decomp = null;
		}
		return decomp;
	}
};

// src/core/Plugin.js
/**
* The `Matter.Plugin` module contains functions for registering and installing plugins on modules.
*
* @class Plugin
*/
var Plugin = class Plugin {
	static _registry = {};
	/**
	* Registers a plugin object so it can be resolved later by name.
	* @method register
	* @param plugin {} The plugin to register.
	* @return {object} The plugin.
	*/
	static register(plugin) {
		if (!Plugin.isPlugin(plugin)) Common.warn("Plugin.register:", Plugin.toString(plugin), "does not implement all required fields.");
		if (plugin.name in Plugin._registry) {
			const registered = Plugin._registry[plugin.name];
			const pluginVersion = Plugin.versionParse(plugin.version).number;
			const registeredVersion = Plugin.versionParse(registered.version).number;
			if (pluginVersion > registeredVersion) {
				Common.warn("Plugin.register:", Plugin.toString(registered), "was upgraded to", Plugin.toString(plugin));
				Plugin._registry[plugin.name] = plugin;
			} else if (pluginVersion < registeredVersion) Common.warn("Plugin.register:", Plugin.toString(registered), "can not be downgraded to", Plugin.toString(plugin));
			else if (plugin !== registered) Common.warn("Plugin.register:", Plugin.toString(plugin), "is already registered to different plugin object");
		} else Plugin._registry[plugin.name] = plugin;
		return plugin;
	}
	/**
	* Resolves a dependency to a plugin object from the registry if it exists.
	* The `dependency` may contain a version, but only the name matters when resolving.
	* @method resolve
	* @param dependency {string} The dependency.
	* @return {object} The plugin if resolved, otherwise `undefined`.
	*/
	static resolve(dependency) {
		return Plugin._registry[Plugin.dependencyParse(dependency).name];
	}
	/**
	* Returns a pretty printed plugin name and version.
	* @method toString
	* @param plugin {} The plugin.
	* @return {string} Pretty printed plugin name and version.
	*/
	static toString(plugin) {
		return typeof plugin === "string" ? plugin : `${plugin.name || "anonymous"}@${plugin.version || plugin.range || "0.0.0"}`;
	}
	/**
	* Returns `true` if the object meets the minimum standard to be considered a plugin.
	* This means it must define the following properties:
	* - `name`
	* - `version`
	* - `install`
	* @method isPlugin
	* @param obj {} The obj to test.
	* @return {boolean} `true` if the object can be considered a plugin otherwise `false`.
	*/
	static isPlugin(obj) {
		return obj && obj.name && obj.version && obj.install;
	}
	/**
	* Returns `true` if a plugin with the given `name` been installed on `module`.
	* @method isUsed
	* @param module {} The module.
	* @param name {string} The plugin name.
	* @return {boolean} `true` if a plugin with the given `name` been installed on `module`, otherwise `false`.
	*/
	static isUsed(module, name) {
		return module.used.indexOf(name) > -1;
	}
	/**
	* Returns `true` if `plugin.for` is applicable to `module` by comparing against `module.name` and `module.version`.
	* If `plugin.for` is not specified then it is assumed to be applicable.
	* The value of `plugin.for` is a string of the format `'module-name'` or `'module-name@version'`.
	* @method isFor
	* @param plugin {} The plugin.
	* @param module {} The module.
	* @return {boolean} `true` if `plugin.for` is applicable to `module`, otherwise `false`.
	*/
	static isFor(plugin, module) {
		const parsed = plugin.for && Plugin.dependencyParse(plugin.for);
		return !plugin.for || module.name === parsed.name && Plugin.versionSatisfies(module.version, parsed.range);
	}
	/**
	* Installs the plugins by calling `plugin.install` on each plugin specified in `plugins` if passed, otherwise `module.uses`.
	* For installing plugins on `Matter` see the convenience function `Matter.use`.
	* Plugins may be specified either by their name or a reference to the plugin object.
	* Plugins themselves may specify further dependencies, but each plugin is installed only once.
	* Order is important, a topological sort is performed to find the best resulting order of installation.
	* This sorting attempts to satisfy every dependency's requested ordering, but may not be exact in all cases.
	* This function logs the resulting status of each dependency in the console, along with any warnings.
	* - A green tick ✅ indicates a dependency was resolved and installed.
	* - An orange diamond 🔶 indicates a dependency was resolved but a warning was thrown for it or one if its dependencies.
	* - A red cross ❌ indicates a dependency could not be resolved.
	* Avoid calling this function multiple times on the same module unless you intend to manually control installation order.
	* @method use
	* @param module {} The module install plugins on.
	* @param [plugins=module.uses] {} The plugins to install on module (optional, defaults to `module.uses`).
	*/
	static use(module, plugins) {
		module.uses = (module.uses || []).concat(plugins || []);
		if (module.uses.length === 0) {
			Common.warn("Plugin.use:", Plugin.toString(module), "does not specify any dependencies to install.");
			return;
		}
		const dependencies = Plugin.dependencies(module);
		const sortedDependencies = Common.topologicalSort(dependencies);
		const status = [];
		for (let i = 0; i < sortedDependencies.length; i += 1) {
			if (sortedDependencies[i] === module.name) continue;
			const plugin = Plugin.resolve(sortedDependencies[i]);
			if (!plugin) {
				status.push(`❌ ${sortedDependencies[i]}`);
				continue;
			}
			if (Plugin.isUsed(module, plugin.name)) continue;
			if (!Plugin.isFor(plugin, module)) {
				Common.warn("Plugin.use:", Plugin.toString(plugin), "is for", plugin.for, "but installed on", `${Plugin.toString(module)}.`);
				plugin._warned = true;
			}
			if (plugin.install) plugin.install(module);
			else {
				Common.warn("Plugin.use:", Plugin.toString(plugin), "does not specify an install function.");
				plugin._warned = true;
			}
			if (plugin._warned) {
				status.push(`🔶 ${Plugin.toString(plugin)}`);
				delete plugin._warned;
			} else status.push(`✅ ${Plugin.toString(plugin)}`);
			module.used.push(plugin.name);
		}
		if (status.length > 0) Common.info(status.join("  "));
	}
	/**
	* Recursively finds all of a module's dependencies and returns a flat dependency graph.
	* @method dependencies
	* @param module {} The module.
	* @return {object} A dependency graph.
	*/
	static dependencies(module, tracked = {}) {
		const parsedBase = Plugin.dependencyParse(module);
		const name = parsedBase.name;
		if (name in tracked) return;
		module = Plugin.resolve(module) || module;
		tracked[name] = (module.uses || []).map((dependency) => {
			if (Plugin.isPlugin(dependency)) Plugin.register(dependency);
			const parsed = Plugin.dependencyParse(dependency);
			const resolved = Plugin.resolve(dependency);
			if (resolved && !Plugin.versionSatisfies(resolved.version, parsed.range)) {
				Common.warn("Plugin.dependencies:", Plugin.toString(resolved), "does not satisfy", Plugin.toString(parsed), "used by", `${Plugin.toString(parsedBase)}.`);
				resolved._warned = true;
				module._warned = true;
			} else if (!resolved) {
				Common.warn("Plugin.dependencies:", Plugin.toString(dependency), "used by", Plugin.toString(parsedBase), "could not be resolved.");
				module._warned = true;
			}
			return parsed.name;
		});
		for (let i = 0; i < tracked[name].length; i += 1) Plugin.dependencies(tracked[name][i], tracked);
		return tracked;
	}
	/**
	* Parses a dependency string into its components.
	* The `dependency` is a string of the format `'module-name'` or `'module-name@version'`.
	* See documentation for `Plugin.versionParse` for a description of the format.
	* This function can also handle dependencies that are already resolved (e.g. a module object).
	* @method dependencyParse
	* @param dependency {string} The dependency of the format `'module-name'` or `'module-name@version'`.
	* @return {object} The dependency parsed into its components.
	*/
	static dependencyParse(dependency) {
		if (typeof dependency === "string") {
			if (!/^[\w-]+(@(\*|[\^~]?\d+\.\d+\.\d+(-[0-9A-Za-z-+]+)?))?$/.test(dependency)) Common.warn("Plugin.dependencyParse:", dependency, "is not a valid dependency string.");
			return {
				name: dependency.split("@")[0],
				range: dependency.split("@")[1] || "*"
			};
		}
		return {
			name: dependency.name,
			range: dependency.range || dependency.version
		};
	}
	/**
	* Parses a version string into its components.
	* Versions are strictly of the format `x.y.z` (as in [semver](http://semver.org/)).
	* Versions may optionally have a prerelease tag in the format `x.y.z-alpha`.
	* Ranges are a strict subset of [npm ranges](https://docs.npmjs.com/misc/semver#advanced-range-syntax).
	* Only the following range types are supported:
	* - Tilde ranges e.g. `~1.2.3`
	* - Caret ranges e.g. `^1.2.3`
	* - Greater than ranges e.g. `>1.2.3`
	* - Greater than or equal ranges e.g. `>=1.2.3`
	* - Exact version e.g. `1.2.3`
	* - Any version `*`
	* @method versionParse
	* @param range {string} The version string.
	* @return {object} The version range parsed into its components.
	*/
	static versionParse(range) {
		const pattern = /^(\*)|(\^|~|>=|>)?\s*((\d+)\.(\d+)\.(\d+))(-[0-9A-Za-z-+]+)?$/;
		if (!pattern.test(range)) Common.warn("Plugin.versionParse:", range, "is not a valid version or range.");
		const parts = pattern.exec(range);
		const major = Number(parts[4]);
		const minor = Number(parts[5]);
		const patch = Number(parts[6]);
		return {
			isRange: Boolean(parts[1] || parts[2]),
			version: parts[3],
			range,
			operator: parts[1] || parts[2] || "",
			major,
			minor,
			patch,
			parts: [
				major,
				minor,
				patch
			],
			prerelease: parts[7],
			number: major * 1e8 + minor * 1e4 + patch
		};
	}
	/**
	* Returns `true` if `version` satisfies the given `range`.
	* See documentation for `Plugin.versionParse` for a description of the format.
	* If a version or range is not specified, then any version (`*`) is assumed to satisfy.
	* @method versionSatisfies
	* @param version {string} The version string.
	* @param range {string} The range string.
	* @return {boolean} `true` if `version` satisfies `range`, otherwise `false`.
	*/
	static versionSatisfies(version, range) {
		range = range || "*";
		const r = Plugin.versionParse(range);
		const v = Plugin.versionParse(version);
		if (r.isRange) {
			if (r.operator === "*" || version === "*") return true;
			if (r.operator === ">") return v.number > r.number;
			if (r.operator === ">=") return v.number >= r.number;
			if (r.operator === "~") return v.major === r.major && v.minor === r.minor && v.patch >= r.patch;
			if (r.operator === "^") {
				if (r.major > 0) return v.major === r.major && v.number >= r.number;
				if (r.minor > 0) return v.minor === r.minor && v.patch >= r.patch;
				return v.patch === r.patch;
			}
		}
		return version === range || version === "*";
	}
};

// src/core/Matter.js
/**
* The `Matter` module is the top level namespace. It also includes a function for installing plugins on top of the library.
*
* @class Matter
*/
var Matter = class Matter {
	/**
	* The library name.
	* @property name
	* @readOnly
	* @type {String}
	*/
	static name = "matter-js";
	/**
	* The library version.
	* @property version
	* @readOnly
	* @type {String}
	*/
	static version = "1.1.2";
	/**
	* A list of plugin dependencies to be installed. These are normally set and installed through `Matter.use`.
	* Alternatively you may set `Matter.uses` manually and install them by calling `Plugin.use(Matter)`.
	* @property uses
	* @type {Array}
	*/
	static uses = [];
	/**
	* The plugins that have been installed through `Matter.Plugin.install`. Read only.
	* @property used
	* @readOnly
	* @type {Array}
	*/
	static used = [];
	/**
	* Installs the given plugins on the `Matter` namespace.
	* This is a short-hand for `Plugin.use`, see it for more information.
	* Call this function once at the start of your code, with all of the plugins you wish to install as arguments.
	* Avoid calling this function multiple times unless you intend to manually control installation order.
	* @method use
	* @param ...plugin {Function} The plugin(s) to install on `base` (multi-argument).
	*/
	static use(...args) {
		Plugin.use(Matter, args);
	}
	/**
	* Chains a function to excute before the original function on the given `path` relative to `Matter`.
	* See also docs for `Common.chain`.
	* @method before
	* @param {string} path The path relative to `Matter`
	* @param {function} func The function to chain before the original
	* @return {function} The chained function that replaced the original
	*/
	static before(path, func) {
		path = path.replace(/^Matter./, "");
		return Common.chainPathBefore(Matter, path, func);
	}
	/**
	* Chains a function to excute after the original function on the given `path` relative to `Matter`.
	* See also docs for `Common.chain`.
	* @method after
	* @param {string} path The path relative to `Matter`
	* @param {function} func The function to chain after the original
	* @return {function} The chained function that replaced the original
	*/
	static after(path, func) {
		path = path.replace(/^Matter./, "");
		return Common.chainPathAfter(Matter, path, func);
	}
};

// src/geometry/Vector.js
/**
* The `Matter.Vector` module contains methods for creating and manipulating vectors.
* Vectors are the basis of all the geometry related operations in the engine.
* A `Matter.Vector` object is of the form `{ x: 0, y: 0 }`.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Vector
*/
var Vector = class Vector {
	/**
	* Creates a new vector.
	* @method create
	* @param {number} x
	* @param {number} y
	* @return {vector} A new vector
	*/
	static create(x, y) {
		return {
			x: x || 0,
			y: y || 0
		};
	}
	/**
	* Returns a new vector with `x` and `y` copied from the given `vector`.
	* @method clone
	* @param {vector} vector
	* @return {vector} A new cloned vector
	*/
	static clone(vector) {
		return {
			x: vector.x,
			y: vector.y
		};
	}
	/**
	* Returns the magnitude (length) of a vector.
	* @method magnitude
	* @param {vector} vector
	* @return {number} The magnitude of the vector
	*/
	static magnitude(vector) {
		return Math.sqrt(vector.x * vector.x + vector.y * vector.y);
	}
	/**
	* Returns the magnitude (length) of a vector (therefore saving a `sqrt` operation).
	* @method magnitudeSquared
	* @param {vector} vector
	* @return {number} The squared magnitude of the vector
	*/
	static magnitudeSquared(vector) {
		return vector.x * vector.x + vector.y * vector.y;
	}
	/**
	* Rotates the vector about (0, 0) by specified angle.
	* @method rotate
	* @param {vector} vector
	* @param {number} angle
	* @param {vector} [output]
	* @return {vector} The vector rotated about (0, 0)
	*/
	static rotate(vector, angle, output) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		if (!output) output = {};
		const x = vector.x * cos - vector.y * sin;
		output.y = vector.x * sin + vector.y * cos;
		output.x = x;
		return output;
	}
	/**
	* Rotates the vector about a specified point by specified angle.
	* @method rotateAbout
	* @param {vector} vector
	* @param {number} angle
	* @param {vector} point
	* @param {vector} [output]
	* @return {vector} A new vector rotated about the point
	*/
	static rotateAbout(vector, angle, point, output) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		if (!output) output = {};
		const x = point.x + ((vector.x - point.x) * cos - (vector.y - point.y) * sin);
		output.y = point.y + ((vector.x - point.x) * sin + (vector.y - point.y) * cos);
		output.x = x;
		return output;
	}
	/**
	* Normalises a vector (such that its magnitude is `1`).
	* @method normalise
	* @param {vector} vector
	* @return {vector} A new vector normalised
	*/
	static normalise(vector) {
		const magnitude = Vector.magnitude(vector);
		if (magnitude === 0) return {
			x: 0,
			y: 0
		};
		return {
			x: vector.x / magnitude,
			y: vector.y / magnitude
		};
	}
	/**
	* Returns the dot-product of two vectors.
	* @method dot
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @return {number} The dot product of the two vectors
	*/
	static dot(vectorA, vectorB) {
		return vectorA.x * vectorB.x + vectorA.y * vectorB.y;
	}
	/**
	* Returns the cross-product of two vectors.
	* @method cross
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @return {number} The cross product of the two vectors
	*/
	static cross(vectorA, vectorB) {
		return vectorA.x * vectorB.y - vectorA.y * vectorB.x;
	}
	/**
	* Returns the cross-product of three vectors.
	* @method cross3
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @param {vector} vectorC
	* @return {number} The cross product of the three vectors
	*/
	static cross3(vectorA, vectorB, vectorC) {
		return (vectorB.x - vectorA.x) * (vectorC.y - vectorA.y) - (vectorB.y - vectorA.y) * (vectorC.x - vectorA.x);
	}
	/**
	* Adds the two vectors.
	* @method add
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @param {vector} [output]
	* @return {vector} A new vector of vectorA and vectorB added
	*/
	static add(vectorA, vectorB, output) {
		if (!output) output = {};
		output.x = vectorA.x + vectorB.x;
		output.y = vectorA.y + vectorB.y;
		return output;
	}
	/**
	* Subtracts the two vectors.
	* @method sub
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @param {vector} [output]
	* @return {vector} A new vector of vectorA and vectorB subtracted
	*/
	static sub(vectorA, vectorB, output) {
		if (!output) output = {};
		output.x = vectorA.x - vectorB.x;
		output.y = vectorA.y - vectorB.y;
		return output;
	}
	/**
	* Multiplies a vector and a scalar.
	* @method mult
	* @param {vector} vector
	* @param {number} scalar
	* @return {vector} A new vector multiplied by scalar
	*/
	static mult(vector, scalar) {
		return {
			x: vector.x * scalar,
			y: vector.y * scalar
		};
	}
	/**
	* Divides a vector and a scalar.
	* @method div
	* @param {vector} vector
	* @param {number} scalar
	* @return {vector} A new vector divided by scalar
	*/
	static div(vector, scalar) {
		return {
			x: vector.x / scalar,
			y: vector.y / scalar
		};
	}
	/**
	* Returns the perpendicular vector. Set `negate` to true for the perpendicular in the opposite direction.
	* @method perp
	* @param {vector} vector
	* @param {bool} [negate=false]
	* @return {vector} The perpendicular vector
	*/
	static perp(vector, negate) {
		negate = negate === true ? -1 : 1;
		return {
			x: negate * -vector.y,
			y: negate * vector.x
		};
	}
	/**
	* Negates both components of a vector such that it points in the opposite direction.
	* @method neg
	* @param {vector} vector
	* @return {vector} The negated vector
	*/
	static neg(vector) {
		return {
			x: -vector.x,
			y: -vector.y
		};
	}
	/**
	* Returns the angle between the vector `vectorB - vectorA` and the x-axis in radians.
	* @method angle
	* @param {vector} vectorA
	* @param {vector} vectorB
	* @return {number} The angle in radians
	*/
	static angle(vectorA, vectorB) {
		return Math.atan2(vectorB.y - vectorA.y, vectorB.x - vectorA.x);
	}
	/**
	* Temporary vector pool (not thread-safe).
	* @property _temp
	* @type {vector[]}
	* @private
	*/
	static _temp = [
		Vector.create(),
		Vector.create(),
		Vector.create(),
		Vector.create(),
		Vector.create(),
		Vector.create()
	];
};

// src/geometry/Axes.js
/**
* The `Matter.Axes` module contains methods for creating and manipulating sets of axes.
*
* @class Axes
*/
var Axes = class {
	/**
	* Creates a new set of axes from the given vertices.
	* @method fromVertices
	* @param {vertices} vertices
	* @return {axes} A new axes from the given vertices
	*/
	static fromVertices(vertices) {
		const axes = {};
		for (let i = 0; i < vertices.length; i++) {
			const j = (i + 1) % vertices.length;
			const normal = Vector.normalise({
				x: vertices[j].y - vertices[i].y,
				y: vertices[i].x - vertices[j].x
			});
			let gradient = normal.y === 0 ? Infinity : normal.x / normal.y;
			gradient = gradient.toFixed(3).toString();
			axes[gradient] = normal;
		}
		return Object.values(axes);
	}
	/**
	* Rotates a set of axes by the given angle.
	* @method rotate
	* @param {axes} axes
	* @param {number} angle
	*/
	static rotate(axes, angle) {
		if (angle === 0) return;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		for (let i = 0; i < axes.length; i++) {
			const axis = axes[i];
			let xx;
			xx = axis.x * cos - axis.y * sin;
			axis.y = axis.x * sin + axis.y * cos;
			axis.x = xx;
		}
	}
};

// src/geometry/Vertices.js
/**
* The `Matter.Vertices` module contains methods for creating and manipulating sets of vertices.
* A set of vertices is an array of `Matter.Vector` with additional indexing properties inserted by `Vertices.create`.
* A `Matter.Body` maintains a set of vertices to represent the shape of the object (its convex hull).
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Vertices
*/
var Vertices = class Vertices {
	/**
	* Creates a new set of `Matter.Body` compatible vertices.
	* The `points` argument accepts an array of `Matter.Vector` points orientated around the origin `(0, 0)`, for example:
	*
	*     [{ x: 0, y: 0 }, { x: 25, y: 50 }, { x: 50, y: 0 }]
	*
	* The `Vertices.create` method returns a new array of vertices, which are similar to Matter.Vector objects,
	* but with some additional references required for efficient collision detection routines.
	*
	* Vertices must be specified in clockwise order.
	*
	* Note that the `body` argument is not optional, a `Matter.Body` reference must be provided.
	*
	* @method create
	* @param {vector[]} points
	* @param {body} body
	*/
	static create(points, body) {
		const vertices = [];
		for (let i = 0; i < points.length; i++) {
			const point = points[i];
			const vertex = {
				x: point.x,
				y: point.y,
				index: i,
				body,
				isInternal: false
			};
			vertices.push(vertex);
		}
		return vertices;
	}
	/**
	* Parses a string containing ordered x y pairs separated by spaces (and optionally commas),
	* into a `Matter.Vertices` object for the given `Matter.Body`.
	* For parsing SVG paths, see `Svg.pathToVertices`.
	* @method fromPath
	* @param {string} path
	* @param {body} body
	* @return {vertices} vertices
	*/
	static fromPath(path, body) {
		const pathPattern = /L?\s*([-\d.e]+)[\s,]*([-\d.e]+)*/gi;
		const points = [];
		path.replace(pathPattern, (match, x, y) => {
			points.push({
				x: parseFloat(x),
				y: parseFloat(y)
			});
		});
		return Vertices.create(points, body);
	}
	/**
	* Returns the centre (centroid) of the set of vertices.
	* @method centre
	* @param {vertices} vertices
	* @return {vector} The centre point
	*/
	static centre(vertices) {
		const area = Vertices.area(vertices, true);
		let centre = {
			x: 0,
			y: 0
		};
		let cross;
		let temp;
		let j;
		for (let i = 0; i < vertices.length; i++) {
			j = (i + 1) % vertices.length;
			cross = Vector.cross(vertices[i], vertices[j]);
			temp = Vector.mult(Vector.add(vertices[i], vertices[j]), cross);
			centre = Vector.add(centre, temp);
		}
		return Vector.div(centre, 6 * area);
	}
	/**
	* Returns the average (mean) of the set of vertices.
	* @method mean
	* @param {vertices} vertices
	* @return {vector} The average point
	*/
	static mean(vertices) {
		const average = {
			x: 0,
			y: 0
		};
		for (let i = 0; i < vertices.length; i++) {
			average.x += vertices[i].x;
			average.y += vertices[i].y;
		}
		return Vector.div(average, vertices.length);
	}
	/**
	* Returns the area of the set of vertices.
	* @method area
	* @param {vertices} vertices
	* @param {bool} signed
	* @return {number} The area
	*/
	static area(vertices, signed) {
		let area = 0;
		let j = vertices.length - 1;
		for (let i = 0; i < vertices.length; i++) {
			area += (vertices[j].x - vertices[i].x) * (vertices[j].y + vertices[i].y);
			j = i;
		}
		if (signed) return area / 2;
		return Math.abs(area) / 2;
	}
	/**
	* Returns the moment of inertia (second moment of area) of the set of vertices given the total mass.
	* @method inertia
	* @param {vertices} vertices
	* @param {number} mass
	* @return {number} The polygon's moment of inertia
	*/
	static inertia(vertices, mass) {
		let numerator = 0;
		let denominator = 0;
		let cross;
		let j;
		const v = vertices;
		for (let n = 0; n < v.length; n++) {
			j = (n + 1) % v.length;
			cross = Math.abs(Vector.cross(v[j], v[n]));
			numerator += cross * (Vector.dot(v[j], v[j]) + Vector.dot(v[j], v[n]) + Vector.dot(v[n], v[n]));
			denominator += cross;
		}
		return mass / 6 * (numerator / denominator);
	}
	/**
	* Translates the set of vertices in-place.
	* @method translate
	* @param {vertices} vertices
	* @param {vector} vector
	* @param {number} scalar
	*/
	static translate(vertices, vector, scalar = 1) {
		const verticesLength = vertices.length;
		const translateX = vector.x * scalar;
		const translateY = vector.y * scalar;
		let i = 0;
		for (; i < verticesLength; i++) {
			vertices[i].x += translateX;
			vertices[i].y += translateY;
		}
		return vertices;
	}
	/**
	* Rotates the set of vertices in-place.
	* @method rotate
	* @param {vertices} vertices
	* @param {number} angle
	* @param {vector} point
	*/
	static rotate(vertices, angle, point) {
		if (angle === 0) return;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		const pointX = point.x;
		const pointY = point.y;
		const verticesLength = vertices.length;
		let vertex;
		let dx;
		let dy;
		let i = 0;
		for (; i < verticesLength; i++) {
			vertex = vertices[i];
			dx = vertex.x - pointX;
			dy = vertex.y - pointY;
			vertex.x = pointX + (dx * cos - dy * sin);
			vertex.y = pointY + (dx * sin + dy * cos);
		}
		return vertices;
	}
	/**
	* Returns `true` if the `point` is inside the set of `vertices`.
	* @method contains
	* @param {vertices} vertices
	* @param {vector} point
	* @return {boolean} True if the vertices contains point, otherwise false
	*/
	static contains(vertices, point) {
		const pointX = point.x;
		const pointY = point.y;
		const verticesLength = vertices.length;
		let vertex = vertices[verticesLength - 1];
		let nextVertex;
		for (let i = 0; i < verticesLength; i++) {
			nextVertex = vertices[i];
			if ((pointX - vertex.x) * (nextVertex.y - vertex.y) + (pointY - vertex.y) * (vertex.x - nextVertex.x) > 0) return false;
			vertex = nextVertex;
		}
		return true;
	}
	/**
	* Scales the vertices from a point (default is centre) in-place.
	* @method scale
	* @param {vertices} vertices
	* @param {number} scaleX
	* @param {number} scaleY
	* @param {vector} point
	*/
	static scale(vertices, scaleX, scaleY, point) {
		if (scaleX === 1 && scaleY === 1) return vertices;
		point = point || Vertices.centre(vertices);
		let vertex;
		let delta;
		for (let i = 0; i < vertices.length; i++) {
			vertex = vertices[i];
			delta = Vector.sub(vertex, point);
			vertices[i].x = point.x + delta.x * scaleX;
			vertices[i].y = point.y + delta.y * scaleY;
		}
		return vertices;
	}
	/**
	* Chamfers a set of vertices by giving them rounded corners, returns a new set of vertices.
	* The radius parameter is a single number or an array to specify the radius for each vertex.
	* @method chamfer
	* @param {vertices} vertices
	* @param {number|number[]} radius
	* @param {number} quality
	* @param {number} qualityMin
	* @param {number} qualityMax
	*/
	static chamfer(vertices, radius, quality = -1, qualityMin, qualityMax) {
		qualityMin = qualityMin || 2;
		qualityMax = qualityMax || 14;
		const radii = typeof radius === "number" ? [radius] : radius;
		const edges = vertices.map((vertex, i) => {
			const next = vertices[(i + 1) % vertices.length];
			const normal = {
				x: next.y - vertex.y,
				y: vertex.x - next.x
			};
			return {
				length: Vector.magnitude(normal),
				normal: Vector.normalise(normal)
			};
		});
		const corners = edges.map((edge, i) => {
			const dot = Vector.dot(edges.at(i - 1).normal, edge.normal);
			const turn = Math.acos(Common.clamp(dot, -1, 1));
			const r = Math.max(0, radii?.[i] ?? radii?.at(-1) ?? 8);
			return {
				turn,
				radius: r,
				inset: r * Math.tan(turn / 2)
			};
		});
		const scales = edges.map((edge, i) => {
			const used = corners[i].inset + corners[(i + 1) % corners.length].inset;
			return used > edge.length ? edge.length / used : 1;
		});
		const newVertices = [];
		for (let i = 0; i < vertices.length; i++) {
			const vertex = vertices[i];
			const alpha = corners[i].turn;
			const currentRadius = corners[i].radius * Math.min(scales.at(i - 1), scales[i]);
			if (!currentRadius || !alpha) {
				newVertices.push(vertex);
				continue;
			}
			const prevNormal = edges.at(i - 1).normal;
			const midNormal = Vector.normalise(Vector.add(prevNormal, edges[i].normal));
			const scaledVertex = Vector.sub(vertex, Vector.mult(midNormal, currentRadius / Math.cos(alpha / 2)));
			let precision = quality;
			if (quality === -1) precision = Math.pow(currentRadius, .32) * 1.75;
			precision = Common.clamp(precision, qualityMin, qualityMax);
			if (precision % 2 === 1) precision += 1;
			precision = Math.ceil(precision);
			const theta = alpha / precision;
			const radiusVector = Vector.mult(prevNormal, currentRadius / Math.cos(theta / 2));
			for (let j = 0; j < precision; j++) newVertices.push(Vector.add(Vector.rotate(radiusVector, theta * (j + .5)), scaledVertex));
		}
		return newVertices;
	}
	/**
	* Sorts the input vertices into clockwise order in place.
	* @method clockwiseSort
	* @param {vertices} vertices
	* @return {vertices} vertices
	*/
	static clockwiseSort(vertices) {
		const centre = Vertices.mean(vertices);
		vertices.sort((vertexA, vertexB) => Vector.angle(centre, vertexA) - Vector.angle(centre, vertexB));
		return vertices;
	}
	/**
	* Returns true if the vertices form a convex shape (vertices must be in clockwise order).
	* @method isConvex
	* @param {vertices} vertices
	* @return {bool} `true` if the `vertices` are convex, `false` if not (or `null` if not computable).
	*/
	static isConvex(vertices) {
		let flag = 0;
		let i;
		let j;
		let k;
		let z;
		const n = vertices.length;
		if (n < 3) return null;
		for (i = 0; i < n; i++) {
			j = (i + 1) % n;
			k = (i + 2) % n;
			z = (vertices[j].x - vertices[i].x) * (vertices[k].y - vertices[j].y);
			z -= (vertices[j].y - vertices[i].y) * (vertices[k].x - vertices[j].x);
			if (z < 0) flag |= 1;
			else if (z > 0) flag |= 2;
			if (flag === 3) return false;
		}
		if (flag !== 0) return true;
		else return null;
	}
	/**
	* Returns the convex hull of the input vertices as a new array of points.
	* @method hull
	* @param {vertices} vertices
	* @return [vertex] vertices
	*/
	static hull(vertices) {
		const upper = [];
		const lower = [];
		let vertex;
		let i;
		vertices = vertices.slice(0);
		vertices.sort((vertexA, vertexB) => {
			const dx = vertexA.x - vertexB.x;
			return dx !== 0 ? dx : vertexA.y - vertexB.y;
		});
		for (i = 0; i < vertices.length; i += 1) {
			vertex = vertices[i];
			while (lower.length >= 2 && Vector.cross3(lower[lower.length - 2], lower[lower.length - 1], vertex) <= 0) lower.pop();
			lower.push(vertex);
		}
		for (i = vertices.length - 1; i >= 0; i -= 1) {
			vertex = vertices[i];
			while (upper.length >= 2 && Vector.cross3(upper[upper.length - 2], upper[upper.length - 1], vertex) <= 0) upper.pop();
			upper.push(vertex);
		}
		upper.pop();
		lower.pop();
		return upper.concat(lower);
	}
};

// src/core/Events.js
/**
* The `Matter.Events` module contains methods to fire and listen to events on other objects.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Events
*/
var Events = class {
	/**
	* Subscribes a callback function to the given object's `eventName`.
	* @method on
	* @param {} object
	* @param {string} eventNames
	* @param {function} callback
	*/
	static on(object, eventNames, callback) {
		const names = eventNames.split(" ");
		let name;
		for (let i = 0; i < names.length; i++) {
			name = names[i];
			object.events = object.events || {};
			object.events[name] = object.events[name] || [];
			object.events[name].push(callback);
		}
		return callback;
	}
	/**
	* Removes the given event callback. If no callback, clears all callbacks in `eventNames`. If no `eventNames`, clears all events.
	* @method off
	* @param {} object
	* @param {string} eventNames
	* @param {function} callback
	*/
	static off(object, eventNames, callback) {
		if (!eventNames) {
			object.events = {};
			return;
		}
		if (!object.events) return;
		if (typeof eventNames === "function") {
			callback = eventNames;
			eventNames = Object.keys(object.events).join(" ");
		}
		const names = eventNames.split(" ");
		for (let i = 0; i < names.length; i++) {
			const callbacks = object.events[names[i]];
			const newCallbacks = [];
			if (callback && callbacks) {
				for (let j = 0; j < callbacks.length; j++) if (callbacks[j] !== callback) newCallbacks.push(callbacks[j]);
			}
			object.events[names[i]] = newCallbacks;
		}
	}
	/**
	* Fires all the callbacks subscribed to the given object's `eventName`, in the order they subscribed, if any.
	* @method trigger
	* @param {} object
	* @param {string} eventNames
	* @param {} event
	*/
	static trigger(object, eventNames, event) {
		let names;
		let name;
		let callbacks;
		let eventClone;
		const events = object.events;
		if (events && Object.keys(events).length > 0) {
			if (!event) event = {};
			names = eventNames.split(" ");
			for (let i = 0; i < names.length; i++) {
				name = names[i];
				callbacks = events[name];
				if (callbacks) {
					eventClone = Common.clone(event, false);
					eventClone.name = name;
					eventClone.source = object;
					for (let j = 0; j < callbacks.length; j++) callbacks[j].call(object, eventClone);
				}
			}
		}
	}
};

// src/core/Sleeping.js
/**
* The `Matter.Sleeping` module contains methods to manage the sleeping state of bodies.
*
* @class Sleeping
*/
var Sleeping = class Sleeping {
	static _motionWakeThreshold = .18;
	static _motionSleepThreshold = .08;
	static _minBias = .9;
	/**
	* Puts bodies to sleep or wakes them up depending on their motion.
	* @method update
	* @param {body[]} bodies
	* @param {number} delta
	*/
	static update(bodies, delta) {
		const timeScale = delta / Common._baseDelta;
		const motionSleepThreshold = Sleeping._motionSleepThreshold;
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const speed = Body.getSpeed(body);
			const angularSpeed = Body.getAngularSpeed(body);
			const motion = speed * speed + angularSpeed * angularSpeed;
			if (body.force.x !== 0 || body.force.y !== 0) {
				Sleeping.set(body, false);
				continue;
			}
			const minMotion = Math.min(body.motion, motion);
			const maxMotion = Math.max(body.motion, motion);
			body.motion = Sleeping._minBias * minMotion + (1 - Sleeping._minBias) * maxMotion;
			if (body.sleepThreshold > 0 && body.motion < motionSleepThreshold) {
				body.sleepCounter += 1;
				if (body.sleepCounter >= body.sleepThreshold / timeScale) Sleeping.set(body, true);
			} else if (body.sleepCounter > 0) body.sleepCounter -= 1;
		}
	}
	static _wakeAfterRemoval(remaining, pairs) {
		const pending = /* @__PURE__ */ new Set();
		for (const pair of pairs) {
			if (pair.isSensor) continue;
			const { parentA, parentB } = pair.collision;
			const a = remaining.has(parentA);
			if (a === remaining.has(parentB)) continue;
			const neighbour = a ? parentA : parentB;
			if (neighbour.isSleeping && !neighbour.isStatic) pending.add(neighbour);
		}
		if (!pending.size) return;
		const contacts = /* @__PURE__ */ new Map();
		const connect = (body, neighbour) => {
			if (!contacts.has(body)) contacts.set(body, []);
			contacts.get(body).push(neighbour);
		};
		for (const pair of pairs) {
			const { parentA, parentB } = pair.collision;
			if (pair.isSensor || parentA.isStatic || parentB.isStatic || !parentA.isSleeping || !parentB.isSleeping || !remaining.has(parentA) || !remaining.has(parentB)) continue;
			connect(parentA, parentB);
			connect(parentB, parentA);
		}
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
		for (let i = 0; i < pairs.length; i++) {
			const pair = pairs[i];
			if (!pair.isActive) continue;
			const collision = pair.collision;
			const bodyA = collision.bodyA.parent;
			const bodyB = collision.bodyB.parent;
			if (bodyA.isSleeping && bodyB.isSleeping || bodyA.isStatic || bodyB.isStatic) continue;
			if (bodyA.isSleeping || bodyB.isSleeping) {
				const sleepingBody = bodyA.isSleeping && !bodyA.isStatic ? bodyA : bodyB;
				const movingBody = sleepingBody === bodyA ? bodyB : bodyA;
				if (!sleepingBody.isStatic && movingBody.motion > motionSleepThreshold) Sleeping.set(sleepingBody, false);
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
			if (!wasSleeping) Events.trigger(body, "sleepStart");
		} else {
			body.isSleeping = false;
			body.sleepCounter = 0;
			if (wasSleeping) Events.trigger(body, "sleepEnd");
		}
	}
};

// src/geometry/Bounds.js
/**
* The `Matter.Bounds` module contains methods for creating and manipulating axis-aligned bounding boxes (AABB).
*
* @class Bounds
*/
var Bounds = class Bounds {
	/**
	* Creates a new axis-aligned bounding box (AABB) for the given vertices.
	* @method create
	* @param {vertices} vertices
	* @return {bounds} A new bounds object
	*/
	static create(vertices) {
		const bounds = {
			min: {
				x: 0,
				y: 0
			},
			max: {
				x: 0,
				y: 0
			}
		};
		if (vertices) Bounds.update(bounds, vertices);
		return bounds;
	}
	/**
	* Updates bounds using the given vertices and extends the bounds given a velocity.
	* @method update
	* @param {bounds} bounds
	* @param {vertices} vertices
	* @param {vector} velocity
	*/
	static update(bounds, vertices, velocity) {
		bounds.min.x = Infinity;
		bounds.max.x = -Infinity;
		bounds.min.y = Infinity;
		bounds.max.y = -Infinity;
		for (let i = 0; i < vertices.length; i++) {
			const vertex = vertices[i];
			if (vertex.x > bounds.max.x) bounds.max.x = vertex.x;
			if (vertex.x < bounds.min.x) bounds.min.x = vertex.x;
			if (vertex.y > bounds.max.y) bounds.max.y = vertex.y;
			if (vertex.y < bounds.min.y) bounds.min.y = vertex.y;
		}
		if (velocity) {
			if (velocity.x > 0) bounds.max.x += velocity.x;
			else bounds.min.x += velocity.x;
			if (velocity.y > 0) bounds.max.y += velocity.y;
			else bounds.min.y += velocity.y;
		}
	}
	/**
	* Returns true if the bounds contains the given point.
	* @method contains
	* @param {bounds} bounds
	* @param {vector} point
	* @return {boolean} True if the bounds contain the point, otherwise false
	*/
	static contains(bounds, point) {
		return point.x >= bounds.min.x && point.x <= bounds.max.x && point.y >= bounds.min.y && point.y <= bounds.max.y;
	}
	/**
	* Returns true if the two bounds intersect.
	* @method overlaps
	* @param {bounds} boundsA
	* @param {bounds} boundsB
	* @return {boolean} True if the bounds overlap, otherwise false
	*/
	static overlaps(boundsA, boundsB) {
		return boundsA.min.x <= boundsB.max.x && boundsA.max.x >= boundsB.min.x && boundsA.max.y >= boundsB.min.y && boundsA.min.y <= boundsB.max.y;
	}
	/**
	* Translates the bounds by the given vector.
	* @method translate
	* @param {bounds} bounds
	* @param {vector} vector
	*/
	static translate(bounds, vector) {
		bounds.min.x += vector.x;
		bounds.max.x += vector.x;
		bounds.min.y += vector.y;
		bounds.max.y += vector.y;
	}
	/**
	* Shifts the bounds to the given position.
	* @method shift
	* @param {bounds} bounds
	* @param {vector} position
	*/
	static shift(bounds, position) {
		const deltaX = bounds.max.x - bounds.min.x;
		const deltaY = bounds.max.y - bounds.min.y;
		bounds.min.x = position.x;
		bounds.max.x = position.x + deltaX;
		bounds.min.y = position.y;
		bounds.max.y = position.y + deltaY;
	}
};

// src/body/Body.js
/**
* The `Matter.Body` module contains methods for creating and manipulating rigid bodies.
* For creating bodies with common configurations such as rectangles, circles and other polygons see the module `Matter.Bodies`.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).

* @class Body
*/
var Body = class Body {
	static _timeCorrection = true;
	static _inertiaScale = 4;
	static _nextCollidingGroupId = 1;
	static _nextNonCollidingGroupId = -1;
	static _nextCategory = 1;
	static _baseDelta = 1e3 / 60;
	id = Common.nextId();
	type = "body";
	label = "Body";
	parts = [];
	plugin = {};
	angle = 0;
	vertices = Vertices.fromPath("L 0 0 L 40 0 L 40 40 L 0 40");
	position = {
		x: 0,
		y: 0
	};
	force = {
		x: 0,
		y: 0
	};
	torque = 0;
	positionImpulse = {
		x: 0,
		y: 0
	};
	constraintImpulse = {
		x: 0,
		y: 0,
		angle: 0
	};
	totalContacts = 0;
	speed = 0;
	angularSpeed = 0;
	velocity = {
		x: 0,
		y: 0
	};
	angularVelocity = 0;
	isSensor = false;
	isStatic = false;
	isSleeping = false;
	motion = 0;
	sleepThreshold = 60;
	density = .001;
	restitution = 0;
	friction = .1;
	frictionStatic = .5;
	frictionAir = .01;
	collisionFilter = {
		category: 1,
		mask: 4294967295,
		group: 0
	};
	slop = .05;
	timeScale = 1;
	render = {
		visible: true,
		opacity: 1,
		strokeStyle: null,
		fillStyle: null,
		lineWidth: null,
		sprite: {
			xScale: 1,
			yScale: 1,
			xOffset: 0,
			yOffset: 0
		}
	};
	events = null;
	bounds = null;
	chamfer = null;
	circleRadius = 0;
	positionPrev = null;
	anglePrev = 0;
	parent = null;
	axes = null;
	area = 0;
	mass = 0;
	inertia = 0;
	deltaTime = 1e3 / 60;
	_original = null;
	constructor(options = {}) {
		Common.extend(this, options);
		Body._initProperties(this, options);
	}
	/**
	* Creates a new rigid body model. The options parameter is an object that specifies any properties you wish to override the defaults.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* Vertices must be specified in clockwise order.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {} options
	* @return {body} body
	*/
	static create(options) {
		return new Body(options);
	}
	/**
	* Returns the next unique group index for which bodies will collide.
	* If `isNonColliding` is `true`, returns the next unique group index for which bodies will _not_ collide.
	* See `body.collisionFilter` for more information.
	* @method nextGroup
	* @param {bool} [isNonColliding=false]
	* @return {Number} Unique group index
	*/
	static nextGroup(isNonColliding) {
		if (isNonColliding) return Body._nextNonCollidingGroupId--;
		return Body._nextCollidingGroupId++;
	}
	/**
	* Returns the next unique category bitfield (starting after the initial default category `0x0001`).
	* There are 32 available. See `body.collisionFilter` for more information.
	* @method nextCategory
	* @return {Number} Unique category bitfield
	*/
	static nextCategory() {
		Body._nextCategory = Body._nextCategory << 1;
		return Body._nextCategory;
	}
	/**
	* Initialises body properties.
	* @method _initProperties
	* @private
	* @param {body} body
	* @param {} [options]
	*/
	static _initProperties(body, options) {
		options = options || {};
		const isStatic = body.isStatic;
		body.isStatic = false;
		Body.set(body, {
			bounds: body.bounds || Bounds.create(body.vertices),
			positionPrev: body.positionPrev || Vector.clone(body.position),
			anglePrev: body.anglePrev || body.angle,
			vertices: body.vertices,
			parts: body.parts || [body],
			isSleeping: body.isSleeping,
			parent: body.parent || body
		});
		Vertices.rotate(body.vertices, body.angle, body.position);
		Axes.rotate(body.axes, body.angle);
		Bounds.update(body.bounds, body.vertices, body.velocity);
		Body.set(body, {
			axes: options.axes || body.axes,
			area: options.area || body.area,
			mass: options.mass || body.mass,
			inertia: options.inertia || body.inertia
		});
		if (isStatic) Body.setStatic(body, true);
		const defaultFillStyle = body.isStatic ? "#14151f" : Common.choose([
			"#f19648",
			"#f5d259",
			"#f55a3c",
			"#063e7b",
			"#ececd1"
		]);
		const defaultStrokeStyle = body.isStatic ? "#555" : "#ccc";
		const defaultLineWidth = body.isStatic && body.render.fillStyle === null ? 1 : 0;
		body.render.fillStyle = body.render.fillStyle || defaultFillStyle;
		body.render.strokeStyle = body.render.strokeStyle || defaultStrokeStyle;
		body.render.lineWidth = body.render.lineWidth || defaultLineWidth;
		body.render.sprite.xOffset += -(body.bounds.min.x - body.position.x) / (body.bounds.max.x - body.bounds.min.x);
		body.render.sprite.yOffset += -(body.bounds.min.y - body.position.y) / (body.bounds.max.y - body.bounds.min.y);
	}
	/**
	* Given a property and a value (or map of), sets the property(s) on the body, using the appropriate setter functions if they exist.
	* Prefer to use the actual setter functions in performance critical situations.
	* @method set
	* @param {body} body
	* @param {} settings A property name (or map of properties and values) to set on the body.
	* @param {} value The value to set if `settings` is a single property name.
	*/
	static set(body, settings, value) {
		let property;
		if (typeof settings === "string") {
			property = settings;
			settings = {};
			settings[property] = value;
		}
		for (property in settings) {
			if (!Object.prototype.hasOwnProperty.call(settings, property)) continue;
			value = settings[property];
			switch (property) {
				case "isStatic":
					Body.setStatic(body, value);
					break;
				case "isSleeping":
					Sleeping.set(body, value);
					break;
				case "mass":
					Body.setMass(body, value);
					break;
				case "density":
					Body.setDensity(body, value);
					break;
				case "inertia":
					Body.setInertia(body, value);
					break;
				case "vertices":
					Body.setVertices(body, value);
					break;
				case "position":
					Body.setPosition(body, value);
					break;
				case "angle":
					Body.setAngle(body, value);
					break;
				case "velocity":
					Body.setVelocity(body, value);
					break;
				case "angularVelocity":
					Body.setAngularVelocity(body, value);
					break;
				case "speed":
					Body.setSpeed(body, value);
					break;
				case "angularSpeed":
					Body.setAngularSpeed(body, value);
					break;
				case "parts":
					Body.setParts(body, value);
					break;
				case "centre":
					Body.setCentre(body, value);
					break;
				default: body[property] = value;
			}
		}
	}
	/**
	* Sets the body as static, including isStatic flag and setting mass and inertia to Infinity.
	* @method setStatic
	* @param {body} body
	* @param {bool} isStatic
	*/
	static setStatic(body, isStatic) {
		for (let i = 0; i < body.parts.length; i++) {
			const part = body.parts[i];
			if (isStatic) {
				if (!part.isStatic) part._original = {
					restitution: part.restitution,
					friction: part.friction,
					mass: part.mass,
					inertia: part.inertia,
					density: part.density,
					inverseMass: part.inverseMass,
					inverseInertia: part.inverseInertia
				};
				part.restitution = 0;
				part.friction = 1;
				part.mass = part.inertia = part.density = Infinity;
				part.inverseMass = part.inverseInertia = 0;
				part.positionPrev.x = part.position.x;
				part.positionPrev.y = part.position.y;
				part.anglePrev = part.angle;
				part.angularVelocity = 0;
				part.speed = 0;
				part.angularSpeed = 0;
				part.motion = 0;
			} else if (part._original) {
				part.restitution = part._original.restitution;
				part.friction = part._original.friction;
				part.mass = part._original.mass;
				part.inertia = part._original.inertia;
				part.density = part._original.density;
				part.inverseMass = part._original.inverseMass;
				part.inverseInertia = part._original.inverseInertia;
				part._original = null;
			}
			part.isStatic = isStatic;
		}
	}
	/**
	* Sets the mass of the body. Inverse mass, density and inertia are automatically updated to reflect the change.
	* @method setMass
	* @param {body} body
	* @param {number} mass
	*/
	static setMass(body, mass) {
		body.inertia = body.inertia / (body.mass / 6) * (mass / 6);
		body.inverseInertia = 1 / body.inertia;
		body.mass = mass;
		body.inverseMass = 1 / body.mass;
		body.density = body.mass / body.area;
	}
	/**
	* Sets the density of the body. Mass and inertia are automatically updated to reflect the change.
	* @method setDensity
	* @param {body} body
	* @param {number} density
	*/
	static setDensity(body, density) {
		Body.setMass(body, density * body.area);
		body.density = density;
	}
	/**
	* Sets the moment of inertia of the body. This is the second moment of area in two dimensions.
	* Inverse inertia is automatically updated to reflect the change. Mass is not changed.
	* @method setInertia
	* @param {body} body
	* @param {number} inertia
	*/
	static setInertia(body, inertia) {
		body.inertia = inertia;
		body.inverseInertia = 1 / body.inertia;
	}
	/**
	* Sets the body's vertices and updates body properties accordingly, including inertia, area and mass (with respect to `body.density`).
	* Vertices will be automatically transformed to be orientated around their centre of mass as the origin.
	* They are then automatically translated to world space based on `body.position`.
	*
	* The `vertices` argument should be passed as an array of `Matter.Vector` points (or a `Matter.Vertices` array).
	* Vertices must form a convex hull. Concave vertices must be decomposed into convex parts.
	*
	* @method setVertices
	* @param {body} body
	* @param {vector[]} vertices
	*/
	static setVertices(body, vertices) {
		if (vertices[0].body === body) body.vertices = vertices;
		else body.vertices = Vertices.create(vertices, body);
		body.axes = Axes.fromVertices(body.vertices);
		body.area = Vertices.area(body.vertices);
		Body.setMass(body, body.density * body.area);
		const centre = Vertices.centre(body.vertices);
		Vertices.translate(body.vertices, centre, -1);
		Body.setInertia(body, Body._inertiaScale * Vertices.inertia(body.vertices, body.mass));
		Vertices.translate(body.vertices, body.position);
		Bounds.update(body.bounds, body.vertices, body.velocity);
	}
	/**
	* Sets the parts of the `body`.
	*
	* See `body.parts` for details and requirements on how parts are used.
	*
	* See Bodies.fromVertices for a related utility.
	*
	* This function updates `body` mass, inertia and centroid based on the parts geometry.
	* Sets each `part.parent` to be this `body`.
	*
	* The convex hull is computed and set on this `body` (unless `autoHull` is `false`).
	* Automatically ensures that the first part in `body.parts` is the `body`.
	* @method setParts
	* @param {body} body
	* @param {body[]} parts
	* @param {bool} [autoHull=true]
	*/
	static setParts(body, parts, autoHull) {
		let i;
		parts = parts.slice(0);
		body.parts.length = 0;
		body.parts.push(body);
		body.parent = body;
		const isStatic = body.isStatic;
		if (isStatic) Body.setStatic(body, false);
		for (i = 0; i < parts.length; i++) {
			const part = parts[i];
			if (part !== body) {
				if (part.isStatic) Body.setStatic(part, false);
				part.parent = body;
				body.parts.push(part);
			}
		}
		if (body.parts.length === 1) {
			if (isStatic) Body.setStatic(body, true);
			return;
		}
		autoHull = autoHull ?? true;
		if (autoHull) {
			let vertices = [];
			for (i = 0; i < parts.length; i++) vertices = vertices.concat(parts[i].vertices);
			Vertices.clockwiseSort(vertices);
			const hull = Vertices.hull(vertices);
			const hullCentre = Vertices.centre(hull);
			Body.setVertices(body, hull);
			Vertices.translate(body.vertices, Vector.sub(hullCentre, body.position));
		}
		const total = Body._totalProperties(body);
		body.area = total.area;
		body.parent = body;
		body.position.x = total.centre.x;
		body.position.y = total.centre.y;
		body.positionPrev.x = total.centre.x;
		body.positionPrev.y = total.centre.y;
		Body.setMass(body, total.mass);
		Body.setInertia(body, total.inertia);
		Body.setPosition(body, total.centre);
		if (isStatic) Body.setStatic(body, true);
	}
	/**
	* Set the centre of mass of the body.
	* The `centre` is a vector in world-space unless `relative` is set, in which case it is a translation.
	* The centre of mass is the point the body rotates about and can be used to simulate non-uniform density.
	* This is equal to moving `body.position` but not the `body.vertices`.
	* Invalid if the `centre` falls outside the body's convex hull.
	* @method setCentre
	* @param {body} body
	* @param {vector} centre
	* @param {bool} relative
	*/
	static setCentre(body, centre, relative) {
		if (!relative) {
			body.positionPrev.x = centre.x - (body.position.x - body.positionPrev.x);
			body.positionPrev.y = centre.y - (body.position.y - body.positionPrev.y);
			body.position.x = centre.x;
			body.position.y = centre.y;
		} else {
			body.positionPrev.x += centre.x;
			body.positionPrev.y += centre.y;
			body.position.x += centre.x;
			body.position.y += centre.y;
		}
	}
	/**
	* Sets the position of the body. By default velocity is unchanged.
	* If `updateVelocity` is `true` then velocity is inferred from the change in position.
	* @method setPosition
	* @param {body} body
	* @param {vector} position
	* @param {boolean} [updateVelocity=false]
	*/
	static setPosition(body, position, updateVelocity) {
		const delta = Vector.sub(position, body.position);
		if (updateVelocity) {
			body.positionPrev.x = body.position.x;
			body.positionPrev.y = body.position.y;
			body.velocity.x = delta.x;
			body.velocity.y = delta.y;
			body.speed = Vector.magnitude(delta);
		} else {
			body.positionPrev.x += delta.x;
			body.positionPrev.y += delta.y;
		}
		for (let i = 0; i < body.parts.length; i++) {
			const part = body.parts[i];
			part.position.x += delta.x;
			part.position.y += delta.y;
			Vertices.translate(part.vertices, delta);
			Bounds.update(part.bounds, part.vertices, body.velocity);
		}
	}
	/**
	* Sets the angle of the body. By default angular velocity is unchanged.
	* If `updateVelocity` is `true` then angular velocity is inferred from the change in angle.
	* @method setAngle
	* @param {body} body
	* @param {number} angle
	* @param {boolean} [updateVelocity=false]
	*/
	static setAngle(body, angle, updateVelocity) {
		const delta = angle - body.angle;
		if (updateVelocity) {
			body.anglePrev = body.angle;
			body.angularVelocity = delta;
			body.angularSpeed = Math.abs(delta);
		} else body.anglePrev += delta;
		for (let i = 0; i < body.parts.length; i++) {
			const part = body.parts[i];
			part.angle += delta;
			Vertices.rotate(part.vertices, delta, body.position);
			Axes.rotate(part.axes, delta);
			Bounds.update(part.bounds, part.vertices, body.velocity);
			if (i > 0) Vector.rotateAbout(part.position, delta, body.position, part.position);
		}
	}
	/**
	* Sets the current linear velocity of the body.
	* Affects body speed.
	* @method setVelocity
	* @param {body} body
	* @param {vector} velocity
	*/
	static setVelocity(body, velocity) {
		const timeScale = body.deltaTime / Body._baseDelta;
		body.positionPrev.x = body.position.x - velocity.x * timeScale;
		body.positionPrev.y = body.position.y - velocity.y * timeScale;
		body.velocity.x = (body.position.x - body.positionPrev.x) / timeScale;
		body.velocity.y = (body.position.y - body.positionPrev.y) / timeScale;
		body.speed = Vector.magnitude(body.velocity);
	}
	/**
	* Gets the current linear velocity of the body.
	* @method getVelocity
	* @param {body} body
	* @return {vector} velocity
	*/
	static getVelocity(body) {
		const timeScale = Body._baseDelta / body.deltaTime;
		return {
			x: (body.position.x - body.positionPrev.x) * timeScale,
			y: (body.position.y - body.positionPrev.y) * timeScale
		};
	}
	/**
	* Gets the current linear speed of the body.
	* Equivalent to the magnitude of its velocity.
	* @method getSpeed
	* @param {body} body
	* @return {number} speed
	*/
	static getSpeed(body) {
		return Vector.magnitude(Body.getVelocity(body));
	}
	/**
	* Sets the current linear speed of the body.
	* Direction is maintained. Affects body velocity.
	* @method setSpeed
	* @param {body} body
	* @param {number} speed
	*/
	static setSpeed(body, speed) {
		Body.setVelocity(body, Vector.mult(Vector.normalise(Body.getVelocity(body)), speed));
	}
	/**
	* Sets the current rotational velocity of the body.
	* Affects body angular speed.
	* @method setAngularVelocity
	* @param {body} body
	* @param {number} velocity
	*/
	static setAngularVelocity(body, velocity) {
		const timeScale = body.deltaTime / Body._baseDelta;
		body.anglePrev = body.angle - velocity * timeScale;
		body.angularVelocity = (body.angle - body.anglePrev) / timeScale;
		body.angularSpeed = Math.abs(body.angularVelocity);
	}
	/**
	* Gets the current rotational velocity of the body.
	* @method getAngularVelocity
	* @param {body} body
	* @return {number} angular velocity
	*/
	static getAngularVelocity(body) {
		return (body.angle - body.anglePrev) * Body._baseDelta / body.deltaTime;
	}
	/**
	* Gets the current rotational speed of the body.
	* Equivalent to the magnitude of its angular velocity.
	* @method getAngularSpeed
	* @param {body} body
	* @return {number} angular speed
	*/
	static getAngularSpeed(body) {
		return Math.abs(Body.getAngularVelocity(body));
	}
	/**
	* Sets the current rotational speed of the body.
	* Direction is maintained. Affects body angular velocity.
	* @method setAngularSpeed
	* @param {body} body
	* @param {number} speed
	*/
	static setAngularSpeed(body, speed) {
		Body.setAngularVelocity(body, Common.sign(Body.getAngularVelocity(body)) * speed);
	}
	/**
	* Moves a body by a given vector relative to its current position. By default velocity is unchanged.
	* If `updateVelocity` is `true` then velocity is inferred from the change in position.
	* @method translate
	* @param {body} body
	* @param {vector} translation
	* @param {boolean} [updateVelocity=false]
	*/
	static translate(body, translation, updateVelocity) {
		Body.setPosition(body, Vector.add(body.position, translation), updateVelocity);
	}
	/**
	* Rotates a body by a given angle relative to its current angle. By default angular velocity is unchanged.
	* If `updateVelocity` is `true` then angular velocity is inferred from the change in angle.
	* @method rotate
	* @param {body} body
	* @param {number} rotation
	* @param {vector} [point]
	* @param {boolean} [updateVelocity=false]
	*/
	static rotate(body, rotation, point, updateVelocity) {
		if (!point) Body.setAngle(body, body.angle + rotation, updateVelocity);
		else {
			const cos = Math.cos(rotation);
			const sin = Math.sin(rotation);
			const dx = body.position.x - point.x;
			const dy = body.position.y - point.y;
			Body.setPosition(body, {
				x: point.x + (dx * cos - dy * sin),
				y: point.y + (dx * sin + dy * cos)
			}, updateVelocity);
			Body.setAngle(body, body.angle + rotation, updateVelocity);
		}
	}
	/**
	* Scales the body, including updating physical properties (mass, area, axes, inertia), from a world-space point (default is body centre).
	* @method scale
	* @param {body} body
	* @param {number} scaleX
	* @param {number} scaleY
	* @param {vector} [point]
	*/
	static scale(body, scaleX, scaleY, point) {
		let totalArea = 0;
		const isStatic = body.isStatic;
		if (isStatic) Body.setStatic(body, false);
		point = point || body.position;
		for (let i = 0; i < body.parts.length; i++) {
			const part = body.parts[i];
			Vertices.scale(part.vertices, scaleX, scaleY, point);
			part.axes = Axes.fromVertices(part.vertices);
			part.area = Vertices.area(part.vertices);
			Body.setMass(part, body.density * part.area);
			part.position.x = point.x + (part.position.x - point.x) * scaleX;
			part.position.y = point.y + (part.position.y - point.y) * scaleY;
			Vertices.translate(part.vertices, {
				x: -part.position.x,
				y: -part.position.y
			});
			Body.setInertia(part, Body._inertiaScale * Vertices.inertia(part.vertices, part.mass));
			Vertices.translate(part.vertices, {
				x: part.position.x,
				y: part.position.y
			});
			if (i > 0) totalArea += part.area;
			Bounds.update(part.bounds, part.vertices, body.velocity);
		}
		if (body.parts.length > 1) {
			body.area = totalArea;
			Body.setMass(body, body.density * totalArea);
			Body.setInertia(body, Body._totalProperties(body).inertia);
		}
		if (isStatic) Body.setStatic(body, true);
		if (body.circleRadius) {
			if (scaleX === scaleY) body.circleRadius *= scaleX;
			else body.circleRadius = null;
		}
	}
	/**
	* Performs an update by integrating the equations of motion on the `body`.
	* This is applied every update by `Matter.Engine` automatically.
	* @method update
	* @param {body} body
	* @param {number} [deltaTime=16.666]
	*/
	static update(body, deltaTime) {
		deltaTime = (deltaTime ?? 1e3 / 60) * body.timeScale;
		const deltaTimeSquared = deltaTime * deltaTime;
		const correction = Body._timeCorrection ? deltaTime / (body.deltaTime || deltaTime) : 1;
		const frictionAir = 1 - body.frictionAir * (deltaTime / Common._baseDelta);
		const velocityPrevX = (body.position.x - body.positionPrev.x) * correction;
		const velocityPrevY = (body.position.y - body.positionPrev.y) * correction;
		body.velocity.x = velocityPrevX * frictionAir + body.force.x / body.mass * deltaTimeSquared;
		body.velocity.y = velocityPrevY * frictionAir + body.force.y / body.mass * deltaTimeSquared;
		body.positionPrev.x = body.position.x;
		body.positionPrev.y = body.position.y;
		body.position.x += body.velocity.x;
		body.position.y += body.velocity.y;
		body.deltaTime = deltaTime;
		body.angularVelocity = (body.angle - body.anglePrev) * frictionAir * correction + body.torque / body.inertia * deltaTimeSquared;
		body.anglePrev = body.angle;
		body.angle += body.angularVelocity;
		for (let i = 0; i < body.parts.length; i++) {
			const part = body.parts[i];
			Vertices.translate(part.vertices, body.velocity);
			if (i > 0) {
				part.position.x += body.velocity.x;
				part.position.y += body.velocity.y;
			}
			if (body.angularVelocity !== 0) {
				Vertices.rotate(part.vertices, body.angularVelocity, body.position);
				Axes.rotate(part.axes, body.angularVelocity);
				if (i > 0) Vector.rotateAbout(part.position, body.angularVelocity, body.position, part.position);
			}
			Bounds.update(part.bounds, part.vertices, body.velocity);
		}
	}
	/**
	* Updates properties `body.velocity`, `body.speed`, `body.angularVelocity` and `body.angularSpeed` which are normalised in relation to `Body._baseDelta`.
	* @method updateVelocities
	* @param {body} body
	*/
	static updateVelocities(body) {
		const timeScale = Body._baseDelta / body.deltaTime;
		const bodyVelocity = body.velocity;
		bodyVelocity.x = (body.position.x - body.positionPrev.x) * timeScale;
		bodyVelocity.y = (body.position.y - body.positionPrev.y) * timeScale;
		body.speed = Math.sqrt(bodyVelocity.x * bodyVelocity.x + bodyVelocity.y * bodyVelocity.y);
		body.angularVelocity = (body.angle - body.anglePrev) * timeScale;
		body.angularSpeed = Math.abs(body.angularVelocity);
	}
	/**
	* Applies the `force` to the `body` from the force origin `position` in world-space, over a single timestep, including applying any resulting angular torque.
	*
	* Forces are useful for effects like gravity, wind or rocket thrust, but can be difficult in practice when precise control is needed. In these cases see `Body.setVelocity` and `Body.setPosition` as an alternative.
	*
	* The force from this function is only applied once for the duration of a single timestep, in other words the duration depends directly on the current engine update `delta` and the rate of calls to this function.
	*
	* Therefore to account for time, you should apply the force constantly over as many engine updates as equivalent to the intended duration.
	*
	* If all or part of the force duration is some fraction of a timestep, first multiply the force by `duration / timestep`.
	*
	* The force origin `position` in world-space must also be specified. Passing `body.position` will result in zero angular effect as the force origin would be at the centre of mass.
	*
	* The `body` will take time to accelerate under a force, the resulting effect depends on duration of the force, the body mass and other forces on the body including friction combined.
	* @method applyForce
	* @param {body} body
	* @param {vector} position The force origin in world-space. Pass `body.position` to avoid angular torque.
	* @param {vector} force
	*/
	static applyForce(body, position, force) {
		const offset = {
			x: position.x - body.position.x,
			y: position.y - body.position.y
		};
		body.force.x += force.x;
		body.force.y += force.y;
		body.torque += offset.x * force.y - offset.y * force.x;
	}
	/**
	* Returns the sums of the properties of all compound parts of the parent body.
	* @method _totalProperties
	* @private
	* @param {body} body
	* @return {}
	*/
	static _totalProperties(body) {
		const properties = {
			mass: 0,
			area: 0,
			inertia: 0,
			centre: {
				x: 0,
				y: 0
			}
		};
		for (let i = body.parts.length === 1 ? 0 : 1; i < body.parts.length; i++) {
			const part = body.parts[i];
			const mass = part.mass !== Infinity ? part.mass : 1;
			properties.mass += mass;
			properties.area += part.area;
			properties.centre = Vector.add(properties.centre, Vector.mult(part.position, mass));
		}
		properties.centre = Vector.div(properties.centre, properties.mass);
		for (let i = body.parts.length === 1 ? 0 : 1; i < body.parts.length; i++) {
			const part = body.parts[i];
			properties.inertia += part.inertia + part.mass * Math.pow(Vector.magnitude(Vector.sub(part.position, properties.centre)), 2);
		}
		return properties;
	}
};

// src/factory/Bodies.js
/**
* The `Matter.Bodies` module contains factory methods for creating rigid body models
* with commonly used body configurations (such as rectangles, circles and other polygons).
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Bodies
*/
var Bodies = class Bodies {
	static _create(shape, options) {
		const { chamfer, ...properties } = options;
		if (chamfer) shape.vertices = Vertices.chamfer(shape.vertices, chamfer.radius, chamfer.quality, chamfer.qualityMin, chamfer.qualityMax);
		return Body.create(Common.extend({}, shape, properties));
	}
	/**
	* Creates a new rigid body model with a rectangle hull.
	* The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properties section of the `Matter.Body` module for detailed information on what you can pass via the `options` object.
	* @method rectangle
	* @param {number} x
	* @param {number} y
	* @param {number} width
	* @param {number} height
	* @param {object} [options]
	* @return {body} A new rectangle body
	*/
	static rectangle(x, y, width, height, options) {
		options = options || {};
		const rectangle = {
			label: "Rectangle Body",
			position: {
				x,
				y
			},
			vertices: Vertices.fromPath(`L 0 0 L ${width} 0 L ${width} ${height} L 0 ${height}`)
		};
		return Bodies._create(rectangle, options);
	}
	/**
	* Creates a new rigid body model with a trapezoid hull.
	* The `slope` is parameterised as a fraction of `width` and must be < 1 to form a valid trapezoid.
	* The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properties section of the `Matter.Body` module for detailed information on what you can pass via the `options` object.
	* @method trapezoid
	* @param {number} x
	* @param {number} y
	* @param {number} width
	* @param {number} height
	* @param {number} slope Must be a number < 1.
	* @param {object} [options]
	* @return {body} A new trapezoid body
	*/
	static trapezoid(x, y, width, height, slope, options) {
		options = options || {};
		if (slope >= 1) Common.warn("Bodies.trapezoid: slope parameter must be < 1.");
		slope *= .5;
		const roof = (1 - slope * 2) * width;
		const x1 = width * slope;
		const x2 = x1 + roof;
		const x3 = x2 + x1;
		let verticesPath;
		if (slope < .5) verticesPath = `L 0 0 L ${x1} ${-height} L ${x2} ${-height} L ${x3} 0`;
		else verticesPath = `L 0 0 L ${x2} ${-height} L ${x3} 0`;
		const trapezoid = {
			label: "Trapezoid Body",
			position: {
				x,
				y
			},
			vertices: Vertices.fromPath(verticesPath)
		};
		return Bodies._create(trapezoid, options);
	}
	/**
	* Creates a new rigid body model with a circle hull.
	* The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properties section of the `Matter.Body` module for detailed information on what you can pass via the `options` object.
	* @method circle
	* @param {number} x
	* @param {number} y
	* @param {number} radius
	* @param {object} [options]
	* @param {number} [maxSides]
	* @return {body} A new circle body
	*/
	static circle(x, y, radius, options, maxSides) {
		options = options || {};
		const circle = {
			label: "Circle Body",
			circleRadius: radius
		};
		maxSides = maxSides || 25;
		let sides = Math.ceil(Math.max(10, Math.min(maxSides, radius)));
		if (sides % 2 === 1) sides += 1;
		return Bodies.polygon(x, y, sides, radius, Common.extend({}, circle, options));
	}
	/**
	* Creates a new rigid body model with a regular polygon hull with the given number of sides.
	* The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properties section of the `Matter.Body` module for detailed information on what you can pass via the `options` object.
	* @method polygon
	* @param {number} x
	* @param {number} y
	* @param {number} sides
	* @param {number} radius
	* @param {object} [options]
	* @return {body} A new regular polygon body
	*/
	static polygon(x, y, sides, radius, options) {
		options = options || {};
		if (sides < 3) return Bodies.circle(x, y, radius, options);
		const theta = 2 * Math.PI / sides;
		const offset = theta * .5;
		let path = "";
		for (let i = 0; i < sides; i += 1) {
			const angle = offset + i * theta;
			const xx = Math.cos(angle) * radius;
			const yy = Math.sin(angle) * radius;
			path += `L ${xx.toFixed(3)} ${yy.toFixed(3)} `;
		}
		const polygon = {
			label: "Polygon Body",
			position: {
				x,
				y
			},
			vertices: Vertices.fromPath(path)
		};
		return Bodies._create(polygon, options);
	}
	/**
	* Utility to create a compound body based on set(s) of vertices.
	*
	* _Note:_ To optionally enable automatic concave vertices decomposition the [poly-decomp](https://github.com/schteppe/poly-decomp.js)
	* package must be first installed and provided see `Common.setDecomp`, otherwise the convex hull of each vertex set will be used.
	*
	* The resulting vertices are reorientated about their centre of mass,
	* and offset such that `body.position` corresponds to this point.
	*
	* The resulting offset may be found if needed by subtracting `body.bounds` from the original input bounds.
	* To later move the centre of mass see `Body.setCentre`.
	*
	* Note that automatic conconcave decomposition results are not always optimal.
	* For best results, simplify the input vertices as much as possible first.
	* By default this function applies some addtional simplification to help.
	*
	* Some outputs may also require further manual processing afterwards to be robust.
	* In particular some parts may need to be overlapped to avoid collision gaps.
	* Thin parts and sharp points should be avoided or removed where possible.
	*
	* The options parameter object specifies any `Matter.Body` properties you wish to override the defaults.
	*
	* See the properties section of the `Matter.Body` module for detailed information on what you can pass via the `options` object.
	* @method fromVertices
	* @param {number} x
	* @param {number} y
	* @param {array} vertexSets One or more arrays of vertex points e.g. `[[{ x: 0, y: 0 }...], ...]`.
	* @param {object} [options] The body options.
	* @param {bool} [flagInternal=false] Optionally marks internal edges with `isInternal`.
	* @param {number} [removeCollinear=0.01] Threshold when simplifying vertices along the same edge.
	* @param {number} [minimumArea=10] Threshold when removing small parts.
	* @param {number} [removeDuplicatePoints=0.01] Threshold when simplifying nearby vertices.
	* @return {body}
	*/
	static fromVertices(x, y, vertexSets, options, flagInternal = false, removeCollinear = .01, minimumArea = 10, removeDuplicatePoints = .01) {
		options = options || {};
		const decomp = Common.getDecomp();
		let canDecomp;
		let body;
		let parts;
		let isConvex;
		let isConcave;
		let vertices;
		let i;
		let j;
		let k;
		let v;
		let z;
		canDecomp = Boolean(decomp && decomp.quickDecomp);
		parts = [];
		if (!Array.isArray(vertexSets[0])) vertexSets = [vertexSets];
		for (v = 0; v < vertexSets.length; v += 1) {
			vertices = vertexSets[v];
			isConvex = Vertices.isConvex(vertices);
			isConcave = !isConvex;
			if (isConcave && !canDecomp) Common.warnOnce("Bodies.fromVertices: Install the 'poly-decomp' library and use Common.setDecomp or provide 'decomp' as a global to decompose concave vertices.");
			if (isConvex || !canDecomp) {
				if (isConvex) vertices = Vertices.clockwiseSort(vertices);
				else vertices = Vertices.hull(vertices);
				parts.push({
					position: {
						x,
						y
					},
					vertices
				});
			} else {
				const concave = vertices.map((vertex) => [vertex.x, vertex.y]);
				decomp.makeCCW(concave);
				if (removeCollinear !== false) decomp.removeCollinearPoints(concave, removeCollinear);
				if (removeDuplicatePoints !== false && decomp.removeDuplicatePoints) decomp.removeDuplicatePoints(concave, removeDuplicatePoints);
				const decomposed = decomp.quickDecomp(concave);
				for (i = 0; i < decomposed.length; i++) {
					const chunkVertices = decomposed[i].map((vertices) => ({
						x: vertices[0],
						y: vertices[1]
					}));
					if (minimumArea > 0 && Vertices.area(chunkVertices) < minimumArea) continue;
					parts.push({
						position: Vertices.centre(chunkVertices),
						vertices: chunkVertices
					});
				}
			}
		}
		for (i = 0; i < parts.length; i++) parts[i] = Body.create(Common.extend(parts[i], options));
		if (flagInternal) {
			const coincident_max_dist = 5;
			for (i = 0; i < parts.length; i++) {
				const partA = parts[i];
				for (j = i + 1; j < parts.length; j++) {
					const partB = parts[j];
					if (Bounds.overlaps(partA.bounds, partB.bounds)) {
						const pav = partA.vertices;
						const pbv = partB.vertices;
						for (k = 0; k < partA.vertices.length; k++) for (z = 0; z < partB.vertices.length; z++) {
							const da = Vector.magnitudeSquared(Vector.sub(pav[(k + 1) % pav.length], pbv[z]));
							const db = Vector.magnitudeSquared(Vector.sub(pav[k], pbv[(z + 1) % pbv.length]));
							if (da < coincident_max_dist && db < coincident_max_dist) {
								pav[k].isInternal = true;
								pbv[z].isInternal = true;
							}
						}
					}
				}
			}
		}
		if (parts.length > 1) {
			body = Body.create(Common.extend({ parts: parts.slice(0) }, options));
			Body.setPosition(body, {
				x,
				y
			});
			return body;
		} else return parts[0];
	}
};

// src/collision/Contact.js
/**
* The `Matter.Contact` module contains methods for creating and manipulating collision contacts.
*
* @class Contact
*/
var Contact = class Contact {
	/**
	* Creates a new contact.
	* @method create
	* @param {vertex} [vertex]
	* @return {contact} A new contact
	*/
	constructor(vertex) {
		this.vertex = vertex;
		this.normalImpulse = 0;
		this.tangentImpulse = 0;
	}
	/**
	* Creates a new contact.
	* @method create
	* @param {vertex} [vertex]
	* @return {contact} A new contact
	*/
	static create(vertex) {
		return new Contact(vertex);
	}
};

// src/collision/Pair.js
/**
* The `Matter.Pair` module contains methods for creating and manipulating collision pairs.
*
* @class Pair
*/
var Pair = class Pair {
	/**
	* Creates a pair.
	* @method create
	* @param {collision} collision
	* @param {number} timestamp
	* @return {pair} A new pair
	*/
	constructor(collision, timestamp) {
		const bodyA = collision.bodyA;
		const bodyB = collision.bodyB;
		this.id = Pair.id(bodyA, bodyB);
		this.bodyA = bodyA;
		this.bodyB = bodyB;
		this.collision = collision;
		this.contacts = [Contact.create(), Contact.create()];
		this.contactCount = 0;
		this.separation = 0;
		this.isActive = true;
		this.isSensor = bodyA.isSensor || bodyB.isSensor;
		this.timeCreated = timestamp;
		this.timeUpdated = timestamp;
		this.inverseMass = 0;
		this.friction = 0;
		this.frictionStatic = 0;
		this.restitution = 0;
		this.slop = 0;
		Pair.update(this, collision, timestamp);
	}
	/**
	* Creates a pair.
	* @method create
	* @param {collision} collision
	* @param {number} timestamp
	* @return {pair} A new pair
	*/
	static create(collision, timestamp) {
		return new Pair(collision, timestamp);
	}
	/**
	* Updates a pair given a collision.
	* @method update
	* @param {pair} pair
	* @param {collision} collision
	* @param {number} timestamp
	*/
	static update(pair, collision, timestamp) {
		const supports = collision.supports;
		const supportCount = collision.supportCount;
		const contacts = pair.contacts;
		const parentA = collision.parentA;
		const parentB = collision.parentB;
		pair.isActive = true;
		pair.timeUpdated = timestamp;
		pair.collision = collision;
		pair.separation = collision.depth;
		pair.inverseMass = parentA.inverseMass + parentB.inverseMass;
		pair.friction = parentA.friction < parentB.friction ? parentA.friction : parentB.friction;
		pair.frictionStatic = parentA.frictionStatic > parentB.frictionStatic ? parentA.frictionStatic : parentB.frictionStatic;
		pair.restitution = parentA.restitution > parentB.restitution ? parentA.restitution : parentB.restitution;
		pair.slop = parentA.slop > parentB.slop ? parentA.slop : parentB.slop;
		pair.contactCount = supportCount;
		collision.pair = pair;
		const supportA = supports[0];
		const supportB = supports[1];
		let contactA = contacts[0];
		let contactB = contacts[1];
		if (contactB.vertex === supportA || contactA.vertex === supportB) {
			contacts[1] = contactA;
			contacts[0] = contactA = contactB;
			contactB = contacts[1];
		}
		contactA.vertex = supportA;
		contactB.vertex = supportB;
	}
	/**
	* Set a pair as active or inactive.
	* @method setActive
	* @param {pair} pair
	* @param {bool} isActive
	* @param {number} timestamp
	*/
	static setActive(pair, isActive, timestamp) {
		if (isActive) {
			pair.isActive = true;
			pair.timeUpdated = timestamp;
		} else {
			pair.isActive = false;
			pair.contactCount = 0;
		}
	}
	/**
	* Get the id for the given pair.
	* @method id
	* @param {body} bodyA
	* @param {body} bodyB
	* @return {string} Unique pairId
	*/
	static id(bodyA, bodyB) {
		return bodyA.id < bodyB.id ? `${bodyA.id.toString(36)}:${bodyB.id.toString(36)}` : `${bodyB.id.toString(36)}:${bodyA.id.toString(36)}`;
	}
};

// src/collision/Collision.js
/**
* The `Matter.Collision` module contains methods for detecting collisions between a given pair of bodies.
*
* For efficient detection between a list of bodies, see `Matter.Detector` and `Matter.Query`.
*
* See `Matter.Engine` for collision events.
*
* @class Collision
*/
var _supports = [];
var _overlapAB = {
	overlap: 0,
	axis: null
};
var _overlapBA = {
	overlap: 0,
	axis: null
};
var Collision = class Collision {
	/**
	* Creates a new collision record.
	* @method create
	* @param {body} bodyA The first body part represented by the collision record
	* @param {body} bodyB The second body part represented by the collision record
	* @return {collision} A new collision record
	*/
	constructor(bodyA, bodyB) {
		this.pair = null;
		this.collided = false;
		this.bodyA = bodyA;
		this.bodyB = bodyB;
		this.parentA = bodyA.parent;
		this.parentB = bodyB.parent;
		this.depth = 0;
		this.normal = {
			x: 0,
			y: 0
		};
		this.tangent = {
			x: 0,
			y: 0
		};
		this.penetration = {
			x: 0,
			y: 0
		};
		this.supports = [null, null];
		this.supportCount = 0;
	}
	/**
	* Creates a new collision record.
	* @method create
	* @param {body} bodyA The first body part represented by the collision record
	* @param {body} bodyB The second body part represented by the collision record
	* @return {collision} A new collision record
	*/
	static create(bodyA, bodyB) {
		return new Collision(bodyA, bodyB);
	}
	/**
	* Detect collision between two bodies.
	* @method collides
	* @param {body} bodyA
	* @param {body} bodyB
	* @param {pairs} [pairs] Optionally reuse collision records from existing pairs.
	* @return {collision|null} A collision record if detected, otherwise null
	*/
	static collides(bodyA, bodyB, pairs) {
		Collision._overlapAxes(_overlapAB, bodyA.vertices, bodyB.vertices, bodyA.axes);
		if (_overlapAB.overlap <= 0) return null;
		Collision._overlapAxes(_overlapBA, bodyB.vertices, bodyA.vertices, bodyB.axes);
		if (_overlapBA.overlap <= 0) return null;
		const pair = pairs && pairs.table[Pair.id(bodyA, bodyB)];
		let collision;
		if (!pair) {
			collision = Collision.create(bodyA, bodyB);
			collision.collided = true;
			collision.bodyA = bodyA.id < bodyB.id ? bodyA : bodyB;
			collision.bodyB = bodyA.id < bodyB.id ? bodyB : bodyA;
			collision.parentA = collision.bodyA.parent;
			collision.parentB = collision.bodyB.parent;
		} else collision = pair.collision;
		bodyA = collision.bodyA;
		bodyB = collision.bodyB;
		let minOverlap;
		if (_overlapAB.overlap < _overlapBA.overlap) minOverlap = _overlapAB;
		else minOverlap = _overlapBA;
		const normal = collision.normal;
		const tangent = collision.tangent;
		const penetration = collision.penetration;
		const supports = collision.supports;
		const depth = minOverlap.overlap;
		const minAxis = minOverlap.axis;
		const deltaX = bodyB.position.x - bodyA.position.x;
		const deltaY = bodyB.position.y - bodyA.position.y;
		let normalX = minAxis.x;
		let normalY = minAxis.y;
		if (normalX * deltaX + normalY * deltaY >= 0) {
			normalX = -normalX;
			normalY = -normalY;
		}
		normal.x = normalX;
		normal.y = normalY;
		tangent.x = -normalY;
		tangent.y = normalX;
		penetration.x = normalX * depth;
		penetration.y = normalY * depth;
		collision.depth = depth;
		const supportsB = Collision._findSupports(bodyA, bodyB, normal, 1);
		let supportCount = 0;
		if (Vertices.contains(bodyA.vertices, supportsB[0])) supports[supportCount++] = supportsB[0];
		if (Vertices.contains(bodyA.vertices, supportsB[1])) supports[supportCount++] = supportsB[1];
		if (supportCount < 2) {
			const supportsA = Collision._findSupports(bodyB, bodyA, normal, -1);
			if (Vertices.contains(bodyB.vertices, supportsA[0])) supports[supportCount++] = supportsA[0];
			if (supportCount < 2 && Vertices.contains(bodyB.vertices, supportsA[1])) supports[supportCount++] = supportsA[1];
		}
		if (supportCount === 0) supports[supportCount++] = supportsB[0];
		collision.supportCount = supportCount;
		return collision;
	}
	/**
	* Find the overlap between two sets of vertices.
	* @method _overlapAxes
	* @private
	* @param {object} result
	* @param {vertices} verticesA
	* @param {vertices} verticesB
	* @param {axes} axes
	*/
	static _overlapAxes(result, verticesA, verticesB, axes) {
		const verticesALength = verticesA.length;
		const verticesBLength = verticesB.length;
		const verticesAX = verticesA[0].x;
		const verticesAY = verticesA[0].y;
		const verticesBX = verticesB[0].x;
		const verticesBY = verticesB[0].y;
		const axesLength = axes.length;
		let overlapMin = Number.MAX_VALUE;
		let overlapAxisNumber = 0;
		let overlap;
		let overlapAB;
		let overlapBA;
		let dot;
		let i;
		let j;
		for (i = 0; i < axesLength; i++) {
			const axis = axes[i];
			const axisX = axis.x;
			const axisY = axis.y;
			let minA = verticesAX * axisX + verticesAY * axisY;
			let minB = verticesBX * axisX + verticesBY * axisY;
			let maxA = minA;
			let maxB = minB;
			for (j = 1; j < verticesALength; j += 1) {
				dot = verticesA[j].x * axisX + verticesA[j].y * axisY;
				if (dot > maxA) maxA = dot;
				else if (dot < minA) minA = dot;
			}
			for (j = 1; j < verticesBLength; j += 1) {
				dot = verticesB[j].x * axisX + verticesB[j].y * axisY;
				if (dot > maxB) maxB = dot;
				else if (dot < minB) minB = dot;
			}
			overlapAB = maxA - minB;
			overlapBA = maxB - minA;
			overlap = overlapAB < overlapBA ? overlapAB : overlapBA;
			if (overlap < overlapMin) {
				overlapMin = overlap;
				overlapAxisNumber = i;
				if (overlap <= 0) break;
			}
		}
		result.axis = axes[overlapAxisNumber];
		result.overlap = overlapMin;
	}
	/**
	* Finds supporting vertices given two bodies along a given direction using hill-climbing.
	* @method _findSupports
	* @private
	* @param {body} bodyA
	* @param {body} bodyB
	* @param {vector} normal
	* @param {number} direction
	* @return [vector]
	*/
	static _findSupports(bodyA, bodyB, normal, direction) {
		const vertices = bodyB.vertices;
		const verticesLength = vertices.length;
		const bodyAPositionX = bodyA.position.x;
		const bodyAPositionY = bodyA.position.y;
		const normalX = normal.x * direction;
		const normalY = normal.y * direction;
		let vertexA = vertices[0];
		let vertexB = vertexA;
		let nearestDistance = normalX * (bodyAPositionX - vertexB.x) + normalY * (bodyAPositionY - vertexB.y);
		let vertexC;
		let distance;
		let j = 1;
		for (; j < verticesLength; j += 1) {
			vertexB = vertices[j];
			distance = normalX * (bodyAPositionX - vertexB.x) + normalY * (bodyAPositionY - vertexB.y);
			if (distance < nearestDistance) {
				nearestDistance = distance;
				vertexA = vertexB;
			}
		}
		vertexC = vertices[(verticesLength + vertexA.index - 1) % verticesLength];
		nearestDistance = normalX * (bodyAPositionX - vertexC.x) + normalY * (bodyAPositionY - vertexC.y);
		vertexB = vertices[(vertexA.index + 1) % verticesLength];
		if (normalX * (bodyAPositionX - vertexB.x) + normalY * (bodyAPositionY - vertexB.y) < nearestDistance) {
			_supports[0] = vertexA;
			_supports[1] = vertexB;
			return _supports;
		}
		_supports[0] = vertexA;
		_supports[1] = vertexC;
		return _supports;
	}
};

// src/body/Composite.js
/**
* A composite is a collection of `Matter.Body`, `Matter.Constraint` and other `Matter.Composite` objects.
*
* They are a container that can represent complex objects made of multiple parts, even if they are not physically connected.
* A composite could contain anything from a single body all the way up to a whole world.
*
* When making any changes to composites, use the included functions rather than changing their properties directly.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Composite
*/
var Composite = class Composite {
	/**
	* Creates a new composite. The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properites section below for detailed information on what you can pass via the `options` object.
	* @param {} [options]
	*/
	constructor(options) {
		const defaults = {
			id: Common.nextId(),
			type: "composite",
			parent: null,
			isModified: false,
			bodies: [],
			constraints: [],
			composites: [],
			label: "Composite",
			plugin: {},
			cache: {
				allBodies: null,
				allConstraints: null,
				allComposites: null
			}
		};
		Object.assign(this, Common.extend(defaults, options));
	}
	/**
	* Creates a new composite. The options parameter is an object that specifies any properties you wish to override the defaults.
	* See the properites section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {} [options]
	* @return {composite} A new composite
	*/
	static create(options) {
		return new Composite(options);
	}
	/**
	* Sets the composite's `isModified` flag.
	* If `updateParents` is true, all parents will be set (default: false).
	* If `updateChildren` is true, all children will be set (default: false).
	* @private
	* @method setModified
	* @param {composite} composite
	* @param {boolean} isModified
	* @param {boolean} [updateParents=false]
	* @param {boolean} [updateChildren=false]
	*/
	static setModified(composite, isModified, updateParents, updateChildren) {
		composite.isModified = isModified;
		if (isModified && composite.cache) {
			composite.cache.allBodies = null;
			composite.cache.allConstraints = null;
			composite.cache.allComposites = null;
		}
		if (updateParents && composite.parent) Composite.setModified(composite.parent, isModified, updateParents, updateChildren);
		if (updateChildren) for (let i = 0; i < composite.composites.length; i++) {
			const childComposite = composite.composites[i];
			Composite.setModified(childComposite, isModified, updateParents, updateChildren);
		}
	}
	/**
	* Generic single or multi-add function. Adds a single or an array of body(s), constraint(s) or composite(s) to the given composite.
	* Triggers `beforeAdd` and `afterAdd` events on the `composite`.
	* @method add
	* @param {composite} composite
	* @param {object|array} object A single or an array of body(s), constraint(s) or composite(s)
	* @return {composite} The original composite with the objects added
	*/
	static add(composite, object) {
		const objects = [].concat(object);
		Events.trigger(composite, "beforeAdd", { object });
		for (let i = 0; i < objects.length; i++) {
			const obj = objects[i];
			switch (obj.type) {
				case "body":
					if (obj.parent !== obj) {
						Common.warn("Composite.add: skipped adding a compound body part (you must add its parent instead)");
						break;
					}
					Composite.addBody(composite, obj);
					break;
				case "constraint":
					Composite.addConstraint(composite, obj);
					break;
				case "composite":
					Composite.addComposite(composite, obj);
					break;
				case "mouseConstraint": Composite.addConstraint(composite, obj.constraint);
			}
		}
		Events.trigger(composite, "afterAdd", { object });
		return composite;
	}
	/**
	* Generic remove function. Removes one or many body(s), constraint(s) or a composite(s) to the given composite.
	* Optionally searching its children recursively.
	* Triggers `beforeRemove` and `afterRemove` events on the `composite`.
	* @method remove
	* @param {composite} composite
	* @param {object|array} object
	* @param {boolean} [deep=false]
	* @return {composite} The original composite with the objects removed
	*/
	static remove(composite, object, deep) {
		const objects = [].concat(object);
		Events.trigger(composite, "beforeRemove", { object });
		for (let i = 0; i < objects.length; i++) {
			const obj = objects[i];
			switch (obj.type) {
				case "body":
					Composite.removeBody(composite, obj, deep);
					break;
				case "constraint":
					Composite.removeConstraint(composite, obj, deep);
					break;
				case "composite":
					Composite.removeComposite(composite, obj, deep);
					break;
				case "mouseConstraint": Composite.removeConstraint(composite, obj.constraint);
			}
		}
		Events.trigger(composite, "afterRemove", { object });
		return composite;
	}
	/**
	* Adds a composite to the given composite.
	* @private
	* @method addComposite
	* @param {composite} compositeA
	* @param {composite} compositeB
	* @return {composite} The original compositeA with the objects from compositeB added
	*/
	static addComposite(compositeA, compositeB) {
		compositeA.composites.push(compositeB);
		compositeB.parent = compositeA;
		Composite.setModified(compositeA, true, true, false);
		return compositeA;
	}
	/**
	* Removes a composite from the given composite, and optionally searching its children recursively.
	* @private
	* @method removeComposite
	* @param {composite} compositeA
	* @param {composite} compositeB
	* @param {boolean} [deep=false]
	* @return {composite} The original compositeA with the composite removed
	*/
	static removeComposite(compositeA, compositeB, deep) {
		const position = compositeA.composites.indexOf(compositeB);
		if (position !== -1) {
			const bodies = Composite.allBodies(compositeB);
			Composite.removeCompositeAt(compositeA, position);
			for (let i = 0; i < bodies.length; i++) bodies[i].sleepCounter = 0;
		}
		if (deep) for (let i = 0; i < compositeA.composites.length; i++) Composite.removeComposite(compositeA.composites[i], compositeB, true);
		return compositeA;
	}
	/**
	* Removes a composite from the given composite.
	* @private
	* @method removeCompositeAt
	* @param {composite} composite
	* @param {number} position
	* @return {composite} The original composite with the composite removed
	*/
	static removeCompositeAt(composite, position) {
		const [removed] = composite.composites.splice(position, 1);
		if (removed?.parent === composite) removed.parent = null;
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Adds a body to the given composite.
	* @private
	* @method addBody
	* @param {composite} composite
	* @param {body} body
	* @return {composite} The original composite with the body added
	*/
	static addBody(composite, body) {
		composite.bodies.push(body);
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Removes a body from the given composite, and optionally searching its children recursively.
	* @private
	* @method removeBody
	* @param {composite} composite
	* @param {body} body
	* @param {boolean} [deep=false]
	* @return {composite} The original composite with the body removed
	*/
	static removeBody(composite, body, deep) {
		const position = composite.bodies.indexOf(body);
		if (position !== -1) {
			Composite.removeBodyAt(composite, position);
			body.sleepCounter = 0;
		}
		if (deep) for (let i = 0; i < composite.composites.length; i++) Composite.removeBody(composite.composites[i], body, true);
		return composite;
	}
	/**
	* Removes a body from the given composite.
	* @private
	* @method removeBodyAt
	* @param {composite} composite
	* @param {number} position
	* @return {composite} The original composite with the body removed
	*/
	static removeBodyAt(composite, position) {
		composite.bodies.splice(position, 1);
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Adds a constraint to the given composite.
	* @private
	* @method addConstraint
	* @param {composite} composite
	* @param {constraint} constraint
	* @return {composite} The original composite with the constraint added
	*/
	static addConstraint(composite, constraint) {
		composite.constraints.push(constraint);
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Removes a constraint from the given composite, and optionally searching its children recursively.
	* @private
	* @method removeConstraint
	* @param {composite} composite
	* @param {constraint} constraint
	* @param {boolean} [deep=false]
	* @return {composite} The original composite with the constraint removed
	*/
	static removeConstraint(composite, constraint, deep) {
		const position = composite.constraints.indexOf(constraint);
		if (position !== -1) Composite.removeConstraintAt(composite, position);
		if (deep) for (let i = 0; i < composite.composites.length; i++) Composite.removeConstraint(composite.composites[i], constraint, true);
		return composite;
	}
	/**
	* Removes a body from the given composite.
	* @private
	* @method removeConstraintAt
	* @param {composite} composite
	* @param {number} position
	* @return {composite} The original composite with the constraint removed
	*/
	static removeConstraintAt(composite, position) {
		composite.constraints.splice(position, 1);
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Removes all bodies, constraints and composites from the given composite.
	* Optionally clearing its children recursively.
	* @method clear
	* @param {composite} composite
	* @param {boolean} keepStatic
	* @param {boolean} [deep=false]
	*/
	static clear(composite, keepStatic, deep) {
		if (deep) for (let i = 0; i < composite.composites.length; i++) Composite.clear(composite.composites[i], keepStatic, true);
		if (keepStatic) composite.bodies = composite.bodies.filter((body) => body.isStatic);
		else composite.bodies.length = 0;
		composite.constraints.length = 0;
		for (const child of composite.composites) if (child.parent === composite) child.parent = null;
		composite.composites.length = 0;
		Composite.setModified(composite, true, true, false);
		return composite;
	}
	/**
	* Returns all bodies in the given composite, including all bodies in its children, recursively.
	* @method allBodies
	* @param {composite} composite
	* @return {body[]} All the bodies
	*/
	static allBodies(composite) {
		if (composite.cache && composite.cache.allBodies) return composite.cache.allBodies;
		let bodies = [].concat(composite.bodies);
		for (let i = 0; i < composite.composites.length; i++) bodies = bodies.concat(Composite.allBodies(composite.composites[i]));
		if (composite.cache) composite.cache.allBodies = bodies;
		return bodies;
	}
	/**
	* Returns all constraints in the given composite, including all constraints in its children, recursively.
	* @method allConstraints
	* @param {composite} composite
	* @return {constraint[]} All the constraints
	*/
	static allConstraints(composite) {
		if (composite.cache && composite.cache.allConstraints) return composite.cache.allConstraints;
		let constraints = [].concat(composite.constraints);
		for (let i = 0; i < composite.composites.length; i++) constraints = constraints.concat(Composite.allConstraints(composite.composites[i]));
		if (composite.cache) composite.cache.allConstraints = constraints;
		return constraints;
	}
	/**
	* Returns all composites in the given composite, including all composites in its children, recursively.
	* @method allComposites
	* @param {composite} composite
	* @return {composite[]} All the composites
	*/
	static allComposites(composite) {
		if (composite.cache && composite.cache.allComposites) return composite.cache.allComposites;
		let composites = [].concat(composite.composites);
		for (let i = 0; i < composite.composites.length; i++) composites = composites.concat(Composite.allComposites(composite.composites[i]));
		if (composite.cache) composite.cache.allComposites = composites;
		return composites;
	}
	/**
	* Searches the composite recursively for an object matching the type and id supplied, null if not found.
	* @method get
	* @param {composite} composite
	* @param {number} id
	* @param {string} type
	* @return {object} The requested object, if found
	*/
	static get(composite, id, type) {
		let objects;
		let object;
		switch (type) {
			case "body":
				objects = Composite.allBodies(composite);
				break;
			case "constraint":
				objects = Composite.allConstraints(composite);
				break;
			case "composite": objects = Composite.allComposites(composite).concat(composite);
		}
		if (!objects) return null;
		object = objects.filter((object) => object.id.toString() === id.toString());
		return object.length === 0 ? null : object[0];
	}
	/**
	* Moves the given object(s) from compositeA to compositeB (equal to a remove followed by an add).
	* @method move
	* @param {compositeA} compositeA
	* @param {object[]} objects
	* @param {compositeB} compositeB
	* @return {composite} Returns compositeA
	*/
	static move(compositeA, objects, compositeB) {
		Composite.remove(compositeA, objects);
		Composite.add(compositeB, objects);
		return compositeA;
	}
	/**
	* Assigns new ids for all objects in the composite, recursively.
	* @method rebase
	* @param {composite} composite
	* @return {composite} Returns composite
	*/
	static rebase(composite) {
		const objects = Composite.allBodies(composite).concat(Composite.allConstraints(composite)).concat(Composite.allComposites(composite));
		for (let i = 0; i < objects.length; i++) objects[i].id = Common.nextId();
		return composite;
	}
	/**
	* Translates all children in the composite by a given vector relative to their current positions,
	* without imparting any velocity.
	* @method translate
	* @param {composite} composite
	* @param {vector} translation
	* @param {bool} [recursive=true]
	*/
	static translate(composite, translation, recursive) {
		const bodies = recursive ? Composite.allBodies(composite) : composite.bodies;
		for (let i = 0; i < bodies.length; i++) Body.translate(bodies[i], translation);
		return composite;
	}
	/**
	* Rotates all children in the composite by a given angle about the given point, without imparting any angular velocity.
	* @method rotate
	* @param {composite} composite
	* @param {number} rotation
	* @param {vector} point
	* @param {bool} [recursive=true]
	*/
	static rotate(composite, rotation, point, recursive) {
		const cos = Math.cos(rotation);
		const sin = Math.sin(rotation);
		const bodies = recursive ? Composite.allBodies(composite) : composite.bodies;
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const dx = body.position.x - point.x;
			const dy = body.position.y - point.y;
			Body.setPosition(body, {
				x: point.x + (dx * cos - dy * sin),
				y: point.y + (dx * sin + dy * cos)
			});
			Body.rotate(body, rotation);
		}
		return composite;
	}
	/**
	* Scales all children in the composite, including updating physical properties (mass, area, axes, inertia), from a world-space point.
	* @method scale
	* @param {composite} composite
	* @param {number} scaleX
	* @param {number} scaleY
	* @param {vector} point
	* @param {bool} [recursive=true]
	*/
	static scale(composite, scaleX, scaleY, point, recursive) {
		const bodies = recursive ? Composite.allBodies(composite) : composite.bodies;
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const dx = body.position.x - point.x;
			const dy = body.position.y - point.y;
			Body.setPosition(body, {
				x: point.x + dx * scaleX,
				y: point.y + dy * scaleY
			});
			Body.scale(body, scaleX, scaleY);
		}
		return composite;
	}
	/**
	* Returns the union of the bounds of all of the composite's bodies.
	* @method bounds
	* @param {composite} composite The composite.
	* @returns {bounds} The composite bounds.
	*/
	static bounds(composite) {
		const bodies = Composite.allBodies(composite);
		const vertices = [];
		for (let i = 0; i < bodies.length; i += 1) {
			const body = bodies[i];
			vertices.push(body.bounds.min, body.bounds.max);
		}
		return Bounds.create(vertices);
	}
};

// src/constraint/Constraint.js
/**
* The `Matter.Constraint` module contains methods for creating and manipulating constraints.
* Constraints are used for specifying that a fixed distance must be maintained between two bodies (or a body and a fixed world-space position).
* The stiffness of constraints can be modified to create springs or elastic.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Constraint
*/
var Constraint = class Constraint {
	static _warming = .4;
	static _torqueDampen = 1;
	static _minLength = 1e-6;
	/**
	* Creates a new constraint.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* To simulate a revolute constraint (or pin joint) set `length: 0` and a high `stiffness` value (e.g. `0.7` or above).
	* If the constraint is unstable, try lowering the `stiffness` value and / or increasing `engine.constraintIterations`.
	* For compound bodies, constraints must be applied to the parent body (not one of its parts).
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @param {} options
	*/
	constructor(options = {}) {
		Common.extend(this, false, options);
		if (this.bodyA && !this.pointA) this.pointA = {
			x: 0,
			y: 0
		};
		if (this.bodyB && !this.pointB) this.pointB = {
			x: 0,
			y: 0
		};
		const initialPointA = this.bodyA ? Vector.add(this.bodyA.position, this.pointA) : this.pointA;
		const initialPointB = this.bodyB ? Vector.add(this.bodyB.position, this.pointB) : this.pointB;
		const length = Vector.magnitude(Vector.sub(initialPointA, initialPointB));
		this.length = typeof this.length !== "undefined" ? this.length : length;
		this.id = this.id || Common.nextId();
		this.label = this.label || "Constraint";
		this.type = "constraint";
		this.stiffness = this.stiffness || (this.length > 0 ? 1 : .7);
		this.damping = this.damping || 0;
		this.angularStiffness = this.angularStiffness || 0;
		this.angleA = this.bodyA ? this.bodyA.angle : this.angleA;
		this.angleB = this.bodyB ? this.bodyB.angle : this.angleB;
		this.plugin = this.plugin ?? {};
		const render = {
			visible: true,
			lineWidth: 2,
			strokeStyle: "#ffffff",
			type: "line",
			anchors: true
		};
		if (this.length === 0 && this.stiffness > .1) {
			render.type = "pin";
			render.anchors = false;
		} else if (this.stiffness < .9) render.type = "spring";
		this.render = Common.extend(render, this.render);
	}
	/**
	* Creates a new constraint.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* To simulate a revolute constraint (or pin joint) set `length: 0` and a high `stiffness` value (e.g. `0.7` or above).
	* If the constraint is unstable, try lowering the `stiffness` value and / or increasing `engine.constraintIterations`.
	* For compound bodies, constraints must be applied to the parent body (not one of its parts).
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {} options
	* @return {constraint} constraint
	*/
	static create(options) {
		return new Constraint(options);
	}
	/**
	* Prepares for solving by constraint warming.
	* @private
	* @method preSolveAll
	* @param {body[]} bodies
	*/
	static preSolveAll(bodies) {
		for (let i = 0; i < bodies.length; i += 1) {
			const body = bodies[i];
			const impulse = body.constraintImpulse;
			if (body.isStatic || impulse.x === 0 && impulse.y === 0 && impulse.angle === 0) continue;
			body.position.x += impulse.x;
			body.position.y += impulse.y;
			body.angle += impulse.angle;
		}
	}
	/**
	* Solves all constraints in a list of collisions.
	* @private
	* @method solveAll
	* @param {constraint[]} constraints
	* @param {number} delta
	*/
	static solveAll(constraints, delta) {
		const timeScale = Common.clamp(delta / Common._baseDelta, 0, 1);
		for (let i = 0; i < constraints.length; i += 1) {
			const constraint = constraints[i];
			const fixedA = !constraint.bodyA || constraint.bodyA && constraint.bodyA.isStatic;
			const fixedB = !constraint.bodyB || constraint.bodyB && constraint.bodyB.isStatic;
			if (fixedA || fixedB) Constraint.solve(constraints[i], timeScale);
		}
		for (let i = 0; i < constraints.length; i += 1) {
			const constraint = constraints[i];
			const fixedA = !constraint.bodyA || constraint.bodyA && constraint.bodyA.isStatic;
			const fixedB = !constraint.bodyB || constraint.bodyB && constraint.bodyB.isStatic;
			if (!fixedA && !fixedB) Constraint.solve(constraints[i], timeScale);
		}
	}
	/**
	* Solves a distance constraint with Gauss-Siedel method.
	* @private
	* @method solve
	* @param {constraint} constraint
	* @param {number} timeScale
	*/
	static solve(constraint, timeScale) {
		const bodyA = constraint.bodyA;
		const bodyB = constraint.bodyB;
		const pointA = constraint.pointA;
		const pointB = constraint.pointB;
		if (!bodyA && !bodyB) return;
		if (bodyA && !bodyA.isStatic) {
			Vector.rotate(pointA, bodyA.angle - constraint.angleA, pointA);
			constraint.angleA = bodyA.angle;
		}
		if (bodyB && !bodyB.isStatic) {
			Vector.rotate(pointB, bodyB.angle - constraint.angleB, pointB);
			constraint.angleB = bodyB.angle;
		}
		let pointAWorld = pointA;
		let pointBWorld = pointB;
		if (bodyA) pointAWorld = Vector.add(bodyA.position, pointA);
		if (bodyB) pointBWorld = Vector.add(bodyB.position, pointB);
		if (!pointAWorld || !pointBWorld) return;
		const delta = Vector.sub(pointAWorld, pointBWorld);
		let currentLength = Vector.magnitude(delta);
		if (currentLength < Constraint._minLength) currentLength = Constraint._minLength;
		const difference = (currentLength - constraint.length) / currentLength;
		const stiffness = constraint.stiffness >= 1 || constraint.length === 0 ? constraint.stiffness * timeScale : constraint.stiffness * timeScale * timeScale;
		const damping = constraint.damping * timeScale;
		const force = Vector.mult(delta, difference * stiffness);
		const massTotal = (bodyA ? bodyA.inverseMass : 0) + (bodyB ? bodyB.inverseMass : 0);
		const resistanceTotal = massTotal + ((bodyA ? bodyA.inverseInertia : 0) + (bodyB ? bodyB.inverseInertia : 0));
		let torque;
		let share;
		let normal;
		let normalVelocity;
		let relativeVelocity;
		if (damping > 0) {
			const zero = Vector.create();
			normal = Vector.div(delta, currentLength);
			relativeVelocity = Vector.sub(bodyB && Vector.sub(bodyB.position, bodyB.positionPrev) || zero, bodyA && Vector.sub(bodyA.position, bodyA.positionPrev) || zero);
			normalVelocity = Vector.dot(normal, relativeVelocity);
		}
		if (bodyA && !bodyA.isStatic) {
			share = bodyA.inverseMass / massTotal;
			bodyA.constraintImpulse.x -= force.x * share;
			bodyA.constraintImpulse.y -= force.y * share;
			bodyA.position.x -= force.x * share;
			bodyA.position.y -= force.y * share;
			if (damping > 0) {
				bodyA.positionPrev.x -= damping * normal.x * normalVelocity * share;
				bodyA.positionPrev.y -= damping * normal.y * normalVelocity * share;
			}
			torque = Vector.cross(pointA, force) / resistanceTotal * Constraint._torqueDampen * bodyA.inverseInertia * (1 - constraint.angularStiffness);
			bodyA.constraintImpulse.angle -= torque;
			bodyA.angle -= torque;
		}
		if (bodyB && !bodyB.isStatic) {
			share = bodyB.inverseMass / massTotal;
			bodyB.constraintImpulse.x += force.x * share;
			bodyB.constraintImpulse.y += force.y * share;
			bodyB.position.x += force.x * share;
			bodyB.position.y += force.y * share;
			if (damping > 0) {
				bodyB.positionPrev.x += damping * normal.x * normalVelocity * share;
				bodyB.positionPrev.y += damping * normal.y * normalVelocity * share;
			}
			torque = Vector.cross(pointB, force) / resistanceTotal * Constraint._torqueDampen * bodyB.inverseInertia * (1 - constraint.angularStiffness);
			bodyB.constraintImpulse.angle += torque;
			bodyB.angle += torque;
		}
	}
	/**
	* Performs body updates required after solving constraints.
	* @private
	* @method postSolveAll
	* @param {body[]} bodies
	*/
	static postSolveAll(bodies) {
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const impulse = body.constraintImpulse;
			if (body.isStatic || impulse.x === 0 && impulse.y === 0 && impulse.angle === 0) continue;
			Sleeping.set(body, false);
			for (let j = 0; j < body.parts.length; j++) {
				const part = body.parts[j];
				Vertices.translate(part.vertices, impulse);
				if (j > 0) {
					part.position.x += impulse.x;
					part.position.y += impulse.y;
				}
				if (impulse.angle !== 0) {
					Vertices.rotate(part.vertices, impulse.angle, body.position);
					Axes.rotate(part.axes, impulse.angle);
					if (j > 0) Vector.rotateAbout(part.position, impulse.angle, body.position, part.position);
				}
				Bounds.update(part.bounds, part.vertices, body.velocity);
			}
			impulse.angle *= Constraint._warming;
			impulse.x *= Constraint._warming;
			impulse.y *= Constraint._warming;
		}
	}
	/**
	* Returns the world-space position of `constraint.pointA`, accounting for `constraint.bodyA`.
	* @method pointAWorld
	* @param {constraint} constraint
	* @returns {vector} the world-space position
	*/
	static pointAWorld(constraint) {
		return {
			x: (constraint.bodyA ? constraint.bodyA.position.x : 0) + (constraint.pointA ? constraint.pointA.x : 0),
			y: (constraint.bodyA ? constraint.bodyA.position.y : 0) + (constraint.pointA ? constraint.pointA.y : 0)
		};
	}
	/**
	* Returns the world-space position of `constraint.pointB`, accounting for `constraint.bodyB`.
	* @method pointBWorld
	* @param {constraint} constraint
	* @returns {vector} the world-space position
	*/
	static pointBWorld(constraint) {
		return {
			x: (constraint.bodyB ? constraint.bodyB.position.x : 0) + (constraint.pointB ? constraint.pointB.x : 0),
			y: (constraint.bodyB ? constraint.bodyB.position.y : 0) + (constraint.pointB ? constraint.pointB.y : 0)
		};
	}
	/**
	* Returns the current length of the constraint.
	* This is the distance between both of the constraint's end points.
	* See `constraint.length` for the target rest length.
	* @method currentLength
	* @param {constraint} constraint
	* @returns {number} the current length
	*/
	static currentLength(constraint) {
		const pointAX = (constraint.bodyA ? constraint.bodyA.position.x : 0) + (constraint.pointA ? constraint.pointA.x : 0);
		const pointAY = (constraint.bodyA ? constraint.bodyA.position.y : 0) + (constraint.pointA ? constraint.pointA.y : 0);
		const pointBX = (constraint.bodyB ? constraint.bodyB.position.x : 0) + (constraint.pointB ? constraint.pointB.x : 0);
		const pointBY = (constraint.bodyB ? constraint.bodyB.position.y : 0) + (constraint.pointB ? constraint.pointB.y : 0);
		const deltaX = pointAX - pointBX;
		const deltaY = pointAY - pointBY;
		return Math.sqrt(deltaX * deltaX + deltaY * deltaY);
	}
};

// src/factory/Composites.js
/**
* The `Matter.Composites` module contains factory methods for creating composite bodies
* with commonly used configurations (such as stacks and chains).
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Composites
*/
var Composites = class Composites {
	/**
	* Create a new composite containing bodies created in the callback in a grid arrangement.
	* This function uses the body's bounds to prevent overlaps.
	* @method stack
	* @param {number} x Starting position in X.
	* @param {number} y Starting position in Y.
	* @param {number} columns
	* @param {number} rows
	* @param {number} columnGap
	* @param {number} rowGap
	* @param {function} callback
	* @return {composite} A new composite containing objects created in the callback
	*/
	static stack(x, y, columns, rows, columnGap, rowGap, callback) {
		const stack = Composite.create({ label: "Stack" });
		let currentX = x;
		let currentY = y;
		let lastBody;
		let i = 0;
		for (let row = 0; row < rows; row++) {
			let maxHeight = 0;
			for (let column = 0; column < columns; column++) {
				const body = callback(currentX, currentY, column, row, lastBody, i);
				if (body) {
					const bodyHeight = body.bounds.max.y - body.bounds.min.y;
					const bodyWidth = body.bounds.max.x - body.bounds.min.x;
					if (bodyHeight > maxHeight) maxHeight = bodyHeight;
					Body.translate(body, {
						x: bodyWidth * .5,
						y: bodyHeight * .5
					});
					currentX = body.bounds.max.x + columnGap;
					Composite.addBody(stack, body);
					lastBody = body;
					i += 1;
				} else currentX += columnGap;
			}
			currentY += maxHeight + rowGap;
			currentX = x;
		}
		return stack;
	}
	/**
	* Chains all bodies in the given composite together using constraints.
	* @method chain
	* @param {composite} composite
	* @param {number} xOffsetA
	* @param {number} yOffsetA
	* @param {number} xOffsetB
	* @param {number} yOffsetB
	* @param {object} options
	* @return {composite} A new composite containing objects chained together with constraints
	*/
	static chain(composite, xOffsetA, yOffsetA, xOffsetB, yOffsetB, options) {
		const bodies = composite.bodies;
		for (let i = 1; i < bodies.length; i++) {
			const bodyA = bodies[i - 1];
			const bodyB = bodies[i];
			const bodyAHeight = bodyA.bounds.max.y - bodyA.bounds.min.y;
			const bodyAWidth = bodyA.bounds.max.x - bodyA.bounds.min.x;
			const bodyBHeight = bodyB.bounds.max.y - bodyB.bounds.min.y;
			const bodyBWidth = bodyB.bounds.max.x - bodyB.bounds.min.x;
			const defaults = {
				bodyA,
				pointA: {
					x: bodyAWidth * xOffsetA,
					y: bodyAHeight * yOffsetA
				},
				bodyB,
				pointB: {
					x: bodyBWidth * xOffsetB,
					y: bodyBHeight * yOffsetB
				}
			};
			const constraint = Common.extend(defaults, options);
			Composite.addConstraint(composite, Constraint.create(constraint));
		}
		composite.label += " Chain";
		return composite;
	}
	/**
	* Connects bodies in the composite with constraints in a grid pattern, with optional cross braces.
	* @method mesh
	* @param {composite} composite
	* @param {number} columns
	* @param {number} rows
	* @param {boolean} crossBrace
	* @param {object} options
	* @return {composite} The composite containing objects meshed together with constraints
	*/
	static mesh(composite, columns, rows, crossBrace, options) {
		const bodies = composite.bodies;
		let row;
		let col;
		let bodyA;
		let bodyB;
		let bodyC;
		for (row = 0; row < rows; row++) {
			for (col = 1; col < columns; col++) {
				bodyA = bodies[col - 1 + row * columns];
				bodyB = bodies[col + row * columns];
				Composite.addConstraint(composite, Constraint.create(Common.extend({
					bodyA,
					bodyB
				}, options)));
			}
			if (row > 0) for (col = 0; col < columns; col++) {
				bodyA = bodies[col + (row - 1) * columns];
				bodyB = bodies[col + row * columns];
				Composite.addConstraint(composite, Constraint.create(Common.extend({
					bodyA,
					bodyB
				}, options)));
				if (crossBrace && col > 0) {
					bodyC = bodies[col - 1 + (row - 1) * columns];
					Composite.addConstraint(composite, Constraint.create(Common.extend({
						bodyA: bodyC,
						bodyB
					}, options)));
				}
				if (crossBrace && col < columns - 1) {
					bodyC = bodies[col + 1 + (row - 1) * columns];
					Composite.addConstraint(composite, Constraint.create(Common.extend({
						bodyA: bodyC,
						bodyB
					}, options)));
				}
			}
		}
		composite.label += " Mesh";
		return composite;
	}
	/**
	* Create a new composite containing bodies created in the callback in a pyramid arrangement.
	* This function uses the body's bounds to prevent overlaps.
	* @method pyramid
	* @param {number} x Starting position in X.
	* @param {number} y Starting position in Y.
	* @param {number} columns
	* @param {number} rows
	* @param {number} columnGap
	* @param {number} rowGap
	* @param {function} callback
	* @return {composite} A new composite containing objects created in the callback
	*/
	static pyramid(x, y, columns, rows, columnGap, rowGap, callback) {
		return Composites.stack(x, y, columns, rows, columnGap, rowGap, (stackX, stackY, column, row, lastBody, i) => {
			const actualRows = Math.min(rows, Math.ceil(columns / 2));
			const lastBodyWidth = lastBody ? lastBody.bounds.max.x - lastBody.bounds.min.x : 0;
			if (row > actualRows) return;
			row = actualRows - row;
			const start = row;
			const end = columns - 1 - row;
			if (column < start || column > end) return;
			if (i === 1) Body.translate(lastBody, {
				x: (column + (columns % 2 === 1 ? 1 : -1)) * lastBodyWidth,
				y: 0
			});
			return callback(x + (lastBody ? column * lastBodyWidth : 0) + column * columnGap, stackY, column, row, lastBody, i);
		});
	}
};

// src/collision/Detector.js
/**
* The `Matter.Detector` module contains methods for efficiently detecting collisions between a list of bodies using a broadphase algorithm.
*
* @class Detector
*/
var Detector = class Detector {
	/**
	* Creates a new collision detector.
	* @method create
	* @param {} options
	* @return {detector} A new collision detector
	*/
	constructor(options) {
		Object.assign(this, Common.extend({
			bodies: [],
			collisions: [],
			pairs: null
		}, options));
	}
	/**
	* Creates a new collision detector.
	* @method create
	* @param {} options
	* @return {detector} A new collision detector
	*/
	static create(options) {
		return new Detector(options);
	}
	/**
	* Sets the list of bodies in the detector.
	* @method setBodies
	* @param {detector} detector
	* @param {body[]} bodies
	*/
	static setBodies(detector, bodies) {
		detector.bodies = bodies.slice(0);
	}
	/**
	* Clears the detector including its list of bodies.
	* @method clear
	* @param {detector} detector
	*/
	static clear(detector) {
		detector.bodies = [];
		detector.collisions = [];
	}
	/**
	* Efficiently finds all collisions among all the bodies in `detector.bodies` using a broadphase algorithm.
	*
	* _Note:_ The specific ordering of collisions returned is not guaranteed between releases and may change for performance reasons.
	* If a specific ordering is required then apply a sort to the resulting array.
	* @method collisions
	* @param {detector} detector
	* @return {collision[]} collisions
	*/
	static collisions(detector) {
		const pairs = detector.pairs;
		const bodies = detector.bodies;
		const bodiesLength = bodies.length;
		const canCollide = Detector.canCollide;
		const collides = Collision.collides;
		const collisions = detector.collisions;
		let collisionIndex = 0;
		let i;
		let j;
		bodies.sort(Detector._compareBoundsX);
		for (i = 0; i < bodiesLength; i++) {
			const bodyA = bodies[i];
			const boundXMax = bodyA.bounds.max.x;
			const boundYMax = bodyA.bounds.max.y;
			const boundYMin = bodyA.bounds.min.y;
			const bodyAStatic = bodyA.isStatic || bodyA.isSleeping;
			const partsALength = bodyA.parts.length;
			const partsASingle = partsALength === 1;
			for (j = i + 1; j < bodiesLength; j++) {
				const bodyB = bodies[j];
				const boundsB = bodyB.bounds;
				if (boundsB.min.x > boundXMax) break;
				if (boundYMax < boundsB.min.y || boundYMin > boundsB.max.y) continue;
				if (bodyAStatic && (bodyB.isStatic || bodyB.isSleeping)) continue;
				if (!canCollide(bodyA.collisionFilter, bodyB.collisionFilter)) continue;
				const partsBLength = bodyB.parts.length;
				if (partsASingle && partsBLength === 1) {
					const collision = collides(bodyA, bodyB, pairs);
					if (collision) collisions[collisionIndex++] = collision;
				} else {
					const partsAStart = partsALength > 1 ? 1 : 0;
					const partsBStart = partsBLength > 1 ? 1 : 0;
					for (let k = partsAStart; k < partsALength; k++) {
						const partA = bodyA.parts[k];
						const boundsA = partA.bounds;
						for (let z = partsBStart; z < partsBLength; z++) {
							const partB = bodyB.parts[z];
							const boundsB = partB.bounds;
							if (boundsA.min.x > boundsB.max.x || boundsA.max.x < boundsB.min.x || boundsA.max.y < boundsB.min.y || boundsA.min.y > boundsB.max.y) continue;
							const collision = collides(partA, partB, pairs);
							if (collision) collisions[collisionIndex++] = collision;
						}
					}
				}
			}
		}
		if (collisions.length !== collisionIndex) collisions.length = collisionIndex;
		return collisions;
	}
	/**
	* Returns `true` if both supplied collision filters will allow a collision to occur.
	* See `body.collisionFilter` for more information.
	* @method canCollide
	* @param {} filterA
	* @param {} filterB
	* @return {bool} `true` if collision can occur
	*/
	static canCollide(filterA, filterB) {
		if (filterA.group === filterB.group && filterA.group !== 0) return filterA.group > 0;
		return (filterA.mask & filterB.category) !== 0 && (filterB.mask & filterA.category) !== 0;
	}
	/**
	* The comparison function used in the broadphase algorithm.
	* Returns the signed delta of the bodies bounds on the x-axis.
	* @private
	* @method _sortCompare
	* @param {body} bodyA
	* @param {body} bodyB
	* @return {number} The signed delta used for sorting
	*/
	static _compareBoundsX(bodyA, bodyB) {
		return bodyA.bounds.min.x - bodyB.bounds.min.x;
	}
};

// src/collision/Resolver.js
/**
* The `Matter.Resolver` module contains methods for resolving collision pairs.
*
* @class Resolver
*/
var Resolver = class Resolver {
	static _restingThresh = 2;
	static _velocityWarming = 10;
	static _restingThreshTangent = Math.sqrt(6);
	static _positionDampen = .9;
	static _positionWarming = .8;
	static _frictionNormalMultiplier = 5;
	static _frictionMaxStatic = Number.MAX_VALUE;
	/**
	* Prepare pairs for position solving.
	* @method preSolvePosition
	* @param {pair[]} pairs
	* @param {boolean} [stiff=false]
	*/
	static preSolvePosition(pairs, stiff = false) {
		let i;
		let pair;
		let contactCount;
		const pairsLength = pairs.length;
		for (i = 0; i < pairsLength; i++) {
			pair = pairs[i];
			if (!pair.isActive || stiff && pair.isSensor) continue;
			contactCount = stiff ? 1 : pair.contactCount;
			pair.collision.parentA.totalContacts += contactCount;
			pair.collision.parentB.totalContacts += contactCount;
		}
	}
	static _updateSeparations(pairs) {
		for (let i = 0; i < pairs.length; i++) {
			const pair = pairs[i];
			if (!pair.isActive || pair.isSensor) continue;
			const { parentA, parentB, normal, depth } = pair.collision;
			pair.separation = depth + normal.x * (parentB.positionImpulse.x - parentA.positionImpulse.x) + normal.y * (parentB.positionImpulse.y - parentA.positionImpulse.y);
		}
	}
	/**
	* Find a solution for pair positions.
	* @method solvePosition
	* @param {pair[]} pairs
	* @param {number} delta
	* @param {number} [damping=1]
	* @param {boolean} [stiff=false]
	*/
	static solvePosition(pairs, delta, damping, stiff = false) {
		let i;
		let pair;
		let collision;
		let bodyA;
		let bodyB;
		let normal;
		let contactShare;
		let positionImpulse;
		const positionDampen = (stiff ? .5 : Resolver._positionDampen) * (damping || 1);
		const slopDampen = Common.clamp(delta / Common._baseDelta, 0, 1);
		const pairsLength = pairs.length;
		Resolver._updateSeparations(pairs);
		for (i = 0; i < pairsLength; i++) {
			pair = pairs[i];
			if (!pair.isActive || pair.isSensor) continue;
			collision = pair.collision;
			bodyA = collision.parentA;
			bodyB = collision.parentB;
			normal = collision.normal;
			positionImpulse = pair.separation - pair.slop * slopDampen;
			if (bodyA.isStatic || bodyB.isStatic) positionImpulse *= stiff ? 3 : 2;
			if (!(bodyA.isStatic || bodyA.isSleeping)) {
				contactShare = positionDampen / bodyA.totalContacts;
				bodyA.positionImpulse.x += normal.x * positionImpulse * contactShare;
				bodyA.positionImpulse.y += normal.y * positionImpulse * contactShare;
			}
			if (!(bodyB.isStatic || bodyB.isSleeping)) {
				contactShare = positionDampen / bodyB.totalContacts;
				bodyB.positionImpulse.x -= normal.x * positionImpulse * contactShare;
				bodyB.positionImpulse.y -= normal.y * positionImpulse * contactShare;
			}
		}
	}
	/**
	* Apply position resolution.
	* @method postSolvePosition
	* @param {body[]} bodies
	* @param {boolean} [stiff=false]
	*/
	static postSolvePosition(bodies, stiff = false) {
		const positionWarming = Resolver._positionWarming;
		const bodiesLength = bodies.length;
		const verticesTranslate = Vertices.translate;
		const boundsUpdate = Bounds.update;
		for (let i = 0; i < bodiesLength; i++) {
			const body = bodies[i];
			const positionImpulse = body.positionImpulse;
			const positionImpulseX = positionImpulse.x;
			const positionImpulseY = positionImpulse.y;
			const velocity = body.velocity;
			if (stiff && !body.totalContacts) {
				positionImpulse.x = positionImpulse.y = 0;
				continue;
			}
			body.totalContacts = 0;
			if (positionImpulseX !== 0 || positionImpulseY !== 0) {
				for (let j = 0; j < body.parts.length; j++) {
					const part = body.parts[j];
					verticesTranslate(part.vertices, positionImpulse);
					boundsUpdate(part.bounds, part.vertices, velocity);
					part.position.x += positionImpulseX;
					part.position.y += positionImpulseY;
				}
				body.positionPrev.x += positionImpulseX;
				body.positionPrev.y += positionImpulseY;
				if (stiff) {
					const warming = 1 / (1 + .012 * Math.sqrt(body.area));
					positionImpulse.x *= warming;
					positionImpulse.y *= warming;
				} else if (positionImpulseX * velocity.x + positionImpulseY * velocity.y < 0) {
					positionImpulse.x = 0;
					positionImpulse.y = 0;
				} else {
					positionImpulse.x *= positionWarming;
					positionImpulse.y *= positionWarming;
				}
			}
		}
	}
	/**
	* Prepare pairs for velocity solving.
	* @method preSolveVelocity
	* @param {pair[]} pairs
	* @param {boolean} [stiff=false]
	*/
	static preSolveVelocity(pairs, stiff = false) {
		const pairsLength = pairs.length;
		let i;
		let j;
		for (i = 0; i < pairsLength; i++) {
			const pair = pairs[i];
			if (!pair.isActive || pair.isSensor) continue;
			const contacts = pair.contacts;
			const contactCount = pair.contactCount;
			const collision = pair.collision;
			const bodyA = collision.parentA;
			const bodyB = collision.parentB;
			const normal = collision.normal;
			const tangent = collision.tangent;
			for (j = 0; j < contactCount; j++) {
				const contact = contacts[j];
				const contactVertex = contact.vertex;
				const tangentImpulse = contact.tangentImpulse;
				let normalImpulse = contact.normalImpulse;
				if (stiff && normalImpulse !== 0) {
					const armA = (contactVertex.x - bodyA.position.x) * normal.y - (contactVertex.y - bodyA.position.y) * normal.x;
					const armB = (contactVertex.x - bodyB.position.x) * normal.y - (contactVertex.y - bodyB.position.y) * normal.x;
					const inverseMass = pair.inverseMass + bodyA.inverseInertia * armA * armA + bodyB.inverseInertia * armB * armB;
					const minImpulse = -Math.max(0, pair.separation) * Resolver._velocityWarming / (contactCount * inverseMass);
					contact.normalImpulse = Math.max(normalImpulse, minImpulse);
					normalImpulse = Math.max(2 * contact.normalImpulse, minImpulse);
				}
				if (normalImpulse !== 0 || tangentImpulse !== 0) {
					const impulseX = normal.x * normalImpulse + tangent.x * tangentImpulse;
					const impulseY = normal.y * normalImpulse + tangent.y * tangentImpulse;
					if (!(bodyA.isStatic || bodyA.isSleeping)) {
						bodyA.positionPrev.x += impulseX * bodyA.inverseMass;
						bodyA.positionPrev.y += impulseY * bodyA.inverseMass;
						bodyA.anglePrev += bodyA.inverseInertia * ((contactVertex.x - bodyA.position.x) * impulseY - (contactVertex.y - bodyA.position.y) * impulseX);
					}
					if (!(bodyB.isStatic || bodyB.isSleeping)) {
						bodyB.positionPrev.x -= impulseX * bodyB.inverseMass;
						bodyB.positionPrev.y -= impulseY * bodyB.inverseMass;
						bodyB.anglePrev -= bodyB.inverseInertia * ((contactVertex.x - bodyB.position.x) * impulseY - (contactVertex.y - bodyB.position.y) * impulseX);
					}
				}
			}
		}
	}
	/**
	* Find a solution for pair velocities.
	* @method solveVelocity
	* @param {pair[]} pairs
	* @param {number} delta
	* @param {boolean} [stiff=false]
	*/
	static solveVelocity(pairs, delta, stiff = false) {
		const timeScale = delta / Common._baseDelta;
		const timeScaleCubed = timeScale * timeScale * timeScale;
		const restingThresh = stiff ? 0 : -Resolver._restingThresh * timeScale;
		const restingThreshTangent = Resolver._restingThreshTangent;
		const frictionNormalMultiplier = Resolver._frictionNormalMultiplier * timeScale;
		const frictionMaxStatic = Resolver._frictionMaxStatic;
		const pairsLength = pairs.length;
		let tangentImpulse;
		let maxFriction;
		let i;
		let j;
		for (i = 0; i < pairsLength; i++) {
			const pair = pairs[i];
			if (!pair.isActive || pair.isSensor) continue;
			const collision = pair.collision;
			const bodyA = collision.parentA;
			const bodyB = collision.parentB;
			const normalX = collision.normal.x;
			const normalY = collision.normal.y;
			const tangentX = collision.tangent.x;
			const tangentY = collision.tangent.y;
			const inverseMassTotal = pair.inverseMass;
			const friction = pair.friction * pair.frictionStatic * frictionNormalMultiplier;
			const contacts = pair.contacts;
			const contactCount = pair.contactCount;
			const contactShare = 1 / contactCount;
			const bodyAVelocityX = bodyA.position.x - bodyA.positionPrev.x;
			const bodyAVelocityY = bodyA.position.y - bodyA.positionPrev.y;
			const bodyAAngularVelocity = bodyA.angle - bodyA.anglePrev;
			const bodyBVelocityX = bodyB.position.x - bodyB.positionPrev.x;
			const bodyBVelocityY = bodyB.position.y - bodyB.positionPrev.y;
			const bodyBAngularVelocity = bodyB.angle - bodyB.anglePrev;
			for (j = 0; j < contactCount; j++) {
				const contact = contacts[j];
				const contactVertex = contact.vertex;
				const offsetAX = contactVertex.x - bodyA.position.x;
				const offsetAY = contactVertex.y - bodyA.position.y;
				const offsetBX = contactVertex.x - bodyB.position.x;
				const offsetBY = contactVertex.y - bodyB.position.y;
				const velocityPointAX = bodyAVelocityX - offsetAY * bodyAAngularVelocity;
				const velocityPointAY = bodyAVelocityY + offsetAX * bodyAAngularVelocity;
				const velocityPointBX = bodyBVelocityX - offsetBY * bodyBAngularVelocity;
				const velocityPointBY = bodyBVelocityY + offsetBX * bodyBAngularVelocity;
				const relativeVelocityX = velocityPointAX - velocityPointBX;
				const relativeVelocityY = velocityPointAY - velocityPointBY;
				const normalVelocity = normalX * relativeVelocityX + normalY * relativeVelocityY;
				const tangentVelocity = tangentX * relativeVelocityX + tangentY * relativeVelocityY;
				const normalOverlap = pair.separation + normalVelocity;
				let normalForce = Math.min(normalOverlap, 1);
				normalForce = normalOverlap < 0 ? 0 : normalForce;
				const frictionLimit = normalForce * friction;
				if (tangentVelocity < -frictionLimit || tangentVelocity > frictionLimit) {
					maxFriction = tangentVelocity > 0 ? tangentVelocity : -tangentVelocity;
					tangentImpulse = pair.friction * (tangentVelocity > 0 ? 1 : -1) * timeScaleCubed;
					if (tangentImpulse < -maxFriction) tangentImpulse = -maxFriction;
					else if (tangentImpulse > maxFriction) tangentImpulse = maxFriction;
				} else {
					tangentImpulse = tangentVelocity;
					maxFriction = frictionMaxStatic;
				}
				const oAcN = offsetAX * normalY - offsetAY * normalX;
				const oBcN = offsetBX * normalY - offsetBY * normalX;
				const share = contactShare / (inverseMassTotal + bodyA.inverseInertia * oAcN * oAcN + bodyB.inverseInertia * oBcN * oBcN);
				let normalImpulse = (1 + pair.restitution) * normalVelocity * share;
				tangentImpulse *= share;
				if (normalVelocity < restingThresh && (!stiff || pair.restitution > 0)) contact.normalImpulse = 0;
				else {
					const contactNormalImpulse = contact.normalImpulse;
					contact.normalImpulse += normalImpulse;
					if (contact.normalImpulse > 0) contact.normalImpulse = 0;
					normalImpulse = contact.normalImpulse - contactNormalImpulse;
					if (stiff) normalImpulse *= 1.5;
				}
				if (tangentVelocity < -restingThreshTangent || tangentVelocity > restingThreshTangent) contact.tangentImpulse = 0;
				else {
					const contactTangentImpulse = contact.tangentImpulse;
					contact.tangentImpulse += tangentImpulse;
					if (contact.tangentImpulse < -maxFriction) contact.tangentImpulse = -maxFriction;
					if (contact.tangentImpulse > maxFriction) contact.tangentImpulse = maxFriction;
					tangentImpulse = contact.tangentImpulse - contactTangentImpulse;
				}
				const impulseX = normalX * normalImpulse + tangentX * tangentImpulse;
				const impulseY = normalY * normalImpulse + tangentY * tangentImpulse;
				if (!(bodyA.isStatic || bodyA.isSleeping)) {
					bodyA.positionPrev.x += impulseX * bodyA.inverseMass;
					bodyA.positionPrev.y += impulseY * bodyA.inverseMass;
					bodyA.anglePrev += (offsetAX * impulseY - offsetAY * impulseX) * bodyA.inverseInertia;
				}
				if (!(bodyB.isStatic || bodyB.isSleeping)) {
					bodyB.positionPrev.x -= impulseX * bodyB.inverseMass;
					bodyB.positionPrev.y -= impulseY * bodyB.inverseMass;
					bodyB.anglePrev -= (offsetBX * impulseY - offsetBY * impulseX) * bodyB.inverseInertia;
				}
			}
		}
	}
};

// src/collision/Pairs.js
/**
* The `Matter.Pairs` module contains methods for creating and manipulating collision pair sets.
*
* @class Pairs
*/
var Pairs = class Pairs {
	/**
	* Creates a new pairs structure.
	* @method create
	* @param {object} options
	* @return {pairs} A new pairs structure
	*/
	constructor(options) {
		Object.assign(this, Common.extend({
			table: {},
			list: [],
			collisionStart: [],
			collisionActive: [],
			collisionEnd: []
		}, options));
	}
	/**
	* Creates a new pairs structure.
	* @method create
	* @param {object} options
	* @return {pairs} A new pairs structure
	*/
	static create(options) {
		return new Pairs(options);
	}
	/**
	* Updates pairs given a list of collisions.
	* @method update
	* @param {object} pairs
	* @param {collision[]} collisions
	* @param {number} timestamp
	* @param {Set<body>} [remaining] Current world bodies when membership changed.
	*/
	static update(pairs, collisions, timestamp, remaining) {
		const pairUpdate = Pair.update;
		const pairCreate = Pair.create;
		const pairSetActive = Pair.setActive;
		const pairsTable = pairs.table;
		const pairsList = pairs.list;
		const collisionStart = pairs.collisionStart;
		const collisionEnd = pairs.collisionEnd;
		const collisionActive = pairs.collisionActive;
		const collisionsLength = collisions.length;
		let pairsListLength = pairsList.length;
		let pairsListIndex = pairsListLength;
		let collisionStartIndex = 0;
		let collisionEndIndex = 0;
		let collisionActiveIndex = 0;
		let collision;
		let pair;
		let i = 0;
		for (; i < collisionsLength; i++) {
			collision = collisions[i];
			pair = collision.pair;
			if (pair) {
				if (pair.isActive) collisionActive[collisionActiveIndex++] = pair;
				pairUpdate(pair, collision, timestamp);
			} else {
				pair = pairCreate(collision, timestamp);
				pairsTable[pair.id] = pair;
				collisionStart[collisionStartIndex++] = pair;
				pairsList[pairsListIndex++] = pair;
			}
		}
		pairsListIndex = 0;
		pairsListLength = pairsList.length;
		for (i = 0; i < pairsListLength; i++) {
			pair = pairsList[i];
			const { parentA, parentB } = pair.collision;
			const inWorld = !remaining || remaining.has(parentA) && remaining.has(parentB);
			if (inWorld && pair.timeUpdated >= timestamp) pairsList[pairsListIndex++] = pair;
			else {
				pairSetActive(pair, false, timestamp);
				const settling = parentA.sleepCounter > 0 && parentB.sleepCounter > 0 || parentA.isStatic && parentB.isSleeping || parentB.isStatic && parentA.isSleeping;
				if (inWorld && settling) pairsList[pairsListIndex++] = pair;
				else {
					collisionEnd[collisionEndIndex++] = pair;
					delete pairsTable[pair.id];
				}
			}
		}
		if (pairsList.length !== pairsListIndex) pairsList.length = pairsListIndex;
		if (collisionStart.length !== collisionStartIndex) collisionStart.length = collisionStartIndex;
		if (collisionEnd.length !== collisionEndIndex) collisionEnd.length = collisionEndIndex;
		if (collisionActive.length !== collisionActiveIndex) collisionActive.length = collisionActiveIndex;
	}
	/**
	* Clears the given pairs structure.
	* @method clear
	* @param {pairs} pairs
	* @return {pairs} pairs
	*/
	static clear(pairs) {
		pairs.table = {};
		pairs.list.length = 0;
		pairs.collisionStart.length = 0;
		pairs.collisionActive.length = 0;
		pairs.collisionEnd.length = 0;
		return pairs;
	}
};

// src/core/Engine.js
/**
* The `Matter.Engine` module contains methods for creating and manipulating engines.
* An engine is a controller that manages updating the simulation of the world.
* See `Matter.Runner` for an optional game loop utility.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Engine
*/
var Engine = class Engine {
	static _deltaMax = 1e3 / 60;
	/**
	* Creates a new engine. The options parameter is an object that specifies any properties you wish to override the defaults.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @param {object} [options]
	*/
	constructor(options) {
		options = options || {};
		Object.assign(this, Common.extend({
			solver: "classic",
			positionIterations: 6,
			velocityIterations: 4,
			constraintIterations: 2,
			enableSleeping: false,
			events: [],
			plugin: {},
			gravity: {
				x: 0,
				y: 1,
				scale: .001
			},
			timing: {
				timestamp: 0,
				timeScale: 1,
				lastDelta: 0,
				lastElapsed: 0,
				lastUpdatesPerFrame: 0
			}
		}, options));
		this.world = options.world || Composite.create({ label: "World" });
		this.pairs = options.pairs || Pairs.create();
		this.detector = options.detector || Detector.create();
		this.detector.pairs = this.pairs;
		this.broadphase = this.detector;
		this.metrics = {};
		this.world.gravity = this.gravity;
		if (options.world) {
			Composite.setModified(this.world, true, false, true);
			Engine._advanceNextId(this.world);
		}
	}
	/**
	* Creates a new engine. The options parameter is an object that specifies any properties you wish to override the defaults.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {object} [options]
	* @return {engine} engine
	*/
	static create(options) {
		return new Engine(options);
	}
	/**
	* Moves the simulation forward in time by `delta` milliseconds.
	* Triggers `beforeUpdate`, `beforeSolve` and `afterUpdate` events.
	* Triggers `collisionStart`, `collisionActive` and `collisionEnd` events.
	* @method update
	* @param {engine} engine
	* @param {number} [delta=16.666]
	*/
	static update(engine, delta) {
		const startTime = Common.now();
		const world = engine.world;
		const detector = engine.detector;
		const pairs = engine.pairs;
		const timing = engine.timing;
		const timestamp = timing.timestamp;
		let i;
		if (delta > Engine._deltaMax) Common.warnOnce("Matter.Engine.update: delta argument is recommended to be less than or equal to", Engine._deltaMax.toFixed(3), "ms.");
		delta = delta ?? Common._baseDelta;
		delta *= timing.timeScale;
		timing.timestamp += delta;
		timing.lastDelta = delta;
		const event = {
			timestamp: timing.timestamp,
			delta
		};
		Events.trigger(engine, "beforeUpdate", event);
		const allBodies = Composite.allBodies(world);
		const allConstraints = Composite.allConstraints(world);
		const remaining = world.isModified && pairs.list.length ? new Set(allBodies) : null;
		if (world.isModified) {
			Detector.setBodies(detector, allBodies);
			Composite.setModified(world, false, false, true);
			if (engine.enableSleeping && remaining) Sleeping._wakeAfterRemoval(remaining, pairs.list);
		}
		if (engine.enableSleeping) Sleeping.update(allBodies, delta);
		Engine._bodiesApplyGravity(allBodies, engine.gravity);
		if (delta > 0) Engine._bodiesUpdate(allBodies, delta);
		Events.trigger(engine, "beforeSolve", event);
		Constraint.preSolveAll(allBodies);
		for (i = 0; i < engine.constraintIterations; i++) Constraint.solveAll(allConstraints, delta);
		Constraint.postSolveAll(allBodies);
		const collisions = Detector.collisions(detector);
		Pairs.update(pairs, collisions, timestamp, remaining);
		if (engine.enableSleeping) Sleeping.afterCollisions(pairs.list);
		if (pairs.collisionStart.length > 0) Events.trigger(engine, "collisionStart", {
			pairs: pairs.collisionStart,
			timestamp: timing.timestamp,
			delta
		});
		const stiff = engine.solver === "stiff";
		const positionDamping = Common.clamp((stiff ? 6 : 20) / engine.positionIterations, 0, 1);
		Resolver.preSolvePosition(pairs.list, stiff);
		for (i = 0; i < engine.positionIterations; i++) Resolver.solvePosition(pairs.list, delta, positionDamping, stiff);
		if (stiff) Resolver._updateSeparations(pairs.list);
		Resolver.postSolvePosition(allBodies, stiff);
		Constraint.preSolveAll(allBodies);
		for (i = 0; i < engine.constraintIterations; i++) Constraint.solveAll(allConstraints, delta);
		Constraint.postSolveAll(allBodies);
		Resolver.preSolveVelocity(pairs.list, stiff);
		for (i = 0; i < engine.velocityIterations; i++) Resolver.solveVelocity(pairs.list, delta, stiff);
		Engine._bodiesUpdateVelocities(allBodies);
		if (pairs.collisionActive.length > 0) Events.trigger(engine, "collisionActive", {
			pairs: pairs.collisionActive,
			timestamp: timing.timestamp,
			delta
		});
		if (pairs.collisionEnd.length > 0) Events.trigger(engine, "collisionEnd", {
			pairs: pairs.collisionEnd,
			timestamp: timing.timestamp,
			delta
		});
		Engine._bodiesClearForces(allBodies);
		Events.trigger(engine, "afterUpdate", event);
		engine.timing.lastElapsed = Common.now() - startTime;
		return engine;
	}
	/**
	* Merges two engines by keeping the configuration of `engineA` but replacing the world with the one from `engineB`.
	* @method merge
	* @param {engine} engineA
	* @param {engine} engineB
	*/
	static merge(engineA, engineB) {
		Common.extend(engineA, engineB);
		if (engineB.world) {
			engineA.world = engineB.world;
			engineA.world.gravity = engineA.gravity;
			Composite.setModified(engineA.world, true, false, true);
			Engine.clear(engineA);
			const bodies = Composite.allBodies(engineA.world);
			for (let i = 0; i < bodies.length; i++) {
				const body = bodies[i];
				Sleeping.set(body, false);
				body.id = Common.nextId();
				for (let j = 0; j < body.parts.length; j++) {
					const part = body.parts[j];
					if (part !== body) part.id = Common.nextId();
				}
			}
		}
	}
	/**
	* Clears the engine pairs and detector.
	* @method clear
	* @param {engine} engine
	*/
	static clear(engine) {
		Pairs.clear(engine.pairs);
		Detector.clear(engine.detector);
	}
	/**
	* Advances `Common._nextId` past ids already present in `world`, including compound parts.
	* @method _advanceNextId
	* @private
	* @param {composite} world
	*/
	static _advanceNextId(world) {
		let maxId = Common._nextId - 1;
		const record = (id) => {
			if (Number.isInteger(id) && id > maxId) maxId = id;
		};
		record(world.id);
		const composites = Composite.allComposites(world);
		for (let i = 0; i < composites.length; i++) record(composites[i].id);
		const constraints = Composite.allConstraints(world);
		for (let i = 0; i < constraints.length; i++) record(constraints[i].id);
		const bodies = Composite.allBodies(world);
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			record(body.id);
			if (body.parts) for (let j = 0; j < body.parts.length; j++) record(body.parts[j].id);
		}
		if (maxId >= Common._nextId) Common._nextId = maxId + 1;
	}
	/**
	* Zeroes the `body.force` and `body.torque` force buffers.
	* @method _bodiesClearForces
	* @private
	* @param {body[]} bodies
	*/
	static _bodiesClearForces(bodies) {
		const bodiesLength = bodies.length;
		for (let i = 0; i < bodiesLength; i++) {
			const body = bodies[i];
			body.force.x = 0;
			body.force.y = 0;
			body.torque = 0;
		}
	}
	/**
	* Applies gravitational acceleration to all `bodies`.
	* This models a [uniform gravitational field](https://en.wikipedia.org/wiki/Gravity_of_Earth), similar to near the surface of a planet.
	*
	* @method _bodiesApplyGravity
	* @private
	* @param {body[]} bodies
	* @param {vector} gravity
	*/
	static _bodiesApplyGravity(bodies, gravity) {
		const gravityScale = typeof gravity.scale !== "undefined" ? gravity.scale : .001;
		const bodiesLength = bodies.length;
		if (gravity.x === 0 && gravity.y === 0 || gravityScale === 0) return;
		for (let i = 0; i < bodiesLength; i++) {
			const body = bodies[i];
			if (body.isStatic || body.isSleeping) continue;
			body.force.y += body.mass * gravity.y * gravityScale;
			body.force.x += body.mass * gravity.x * gravityScale;
		}
	}
	/**
	* Applies `Body.update` to all given `bodies`.
	* @method _bodiesUpdate
	* @private
	* @param {body[]} bodies
	* @param {number} delta The amount of time elapsed between updates
	*/
	static _bodiesUpdate(bodies, delta) {
		const bodiesLength = bodies.length;
		for (let i = 0; i < bodiesLength; i++) {
			const body = bodies[i];
			if (body.isStatic || body.isSleeping) continue;
			Body.update(body, delta);
		}
	}
	/**
	* Applies `Body.updateVelocities` to all given `bodies`.
	* @method _bodiesUpdateVelocities
	* @private
	* @param {body[]} bodies
	*/
	static _bodiesUpdateVelocities(bodies) {
		const bodiesLength = bodies.length;
		for (let i = 0; i < bodiesLength; i++) Body.updateVelocities(bodies[i]);
	}
};

// src/core/Mouse.js
/**
* The `Matter.Mouse` module contains methods for creating and manipulating mouse inputs.
*
* @class Mouse
*/
var _releaseListeners = /* @__PURE__ */ new WeakMap();
var activeTouch = (mouse, touches) => {
	for (const touch of touches) if ((touch.identifier ?? 0) === mouse._touchId) return touch;
};
var Mouse = class Mouse {
	/**
	* Creates a mouse input.
	* @param {HTMLElement} element
	*/
	constructor(element) {
		if (!element) Common.log("Mouse.create: element was undefined, defaulting to document.body", "warn");
		this.element = null;
		this.absolute = {
			x: 0,
			y: 0
		};
		this.position = {
			x: 0,
			y: 0
		};
		this.mousedownPosition = {
			x: 0,
			y: 0
		};
		this.mouseupPosition = {
			x: 0,
			y: 0
		};
		this.offset = {
			x: 0,
			y: 0
		};
		this.scale = {
			x: 1,
			y: 1
		};
		this.wheelDelta = 0;
		this.button = -1;
		this._touchId = null;
		this.sourceEvents = {
			mousemove: null,
			mousedown: null,
			mouseup: null,
			mousewheel: null
		};
		const mouse = this;
		this.mousemove = function(event) {
			const touches = event.changedTouches;
			const touch = touches && activeTouch(mouse, touches);
			if (touches ? !touch : mouse.button !== -1 && mouse._touchId !== null) return;
			if (touch) {
				mouse.button = 0;
				mouse._touchId = touch.identifier ?? 0;
				if (event.cancelable !== false) event.preventDefault();
				Mouse._watchRelease(mouse);
			} else if (mouse.button !== -1 && event.isTrusted && typeof event.buttons === "number" && (event.buttons === 0 || mouse.button === 0 && !(event.buttons & 1))) {
				mouse.button = -1;
				Mouse._unwatchRelease(mouse);
			}
			const position = Mouse._getRelativeMousePosition(touch || event, mouse.element, mouse.pixelRatio);
			mouse.absolute.x = position.x;
			mouse.absolute.y = position.y;
			mouse.position.x = mouse.absolute.x * mouse.scale.x + mouse.offset.x;
			mouse.position.y = mouse.absolute.y * mouse.scale.y + mouse.offset.y;
			mouse.sourceEvents.mousemove = event;
		};
		this.mousedown = function(event) {
			if (mouse.button === 0 || mouse.button !== -1 && event.changedTouches) return;
			if (event.changedTouches?.length === 0) return;
			const touch = event.changedTouches?.[0];
			const position = Mouse._getRelativeMousePosition(touch || event, mouse.element, mouse.pixelRatio);
			if (touch) {
				mouse.button = 0;
				mouse._touchId = touch.identifier ?? 0;
				if (event.cancelable !== false) event.preventDefault();
			} else {
				mouse._touchId = null;
				mouse.button = event.button;
			}
			Mouse._watchRelease(mouse);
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
			const touch = touches && activeTouch(mouse, touches);
			if (touches) {
				if (mouse._touchId === null || touches.length && !touch) return;
				if (mouse.button === -1) {
					mouse._touchId = null;
					return;
				}
			} else if (mouse._touchId !== null || mouse.button !== -1 && event.button !== mouse.button) return;
			if (touches && event.cancelable !== false) event.preventDefault();
			mouse.button = -1;
			Mouse._unwatchRelease(mouse);
			if (touches ? touches.length > 0 : typeof event.pageX === "number" && typeof event.pageY === "number") {
				const position = Mouse._getRelativeMousePosition(touch || event, mouse.element, mouse.pixelRatio);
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
		if (previous && previous !== element) {
			previous.removeEventListener("mousemove", mouse.mousemove);
			previous.removeEventListener("mousedown", mouse.mousedown);
			previous.removeEventListener("mouseup", mouse.mouseup);
			previous.removeEventListener("wheel", mouse.mousewheel);
			previous.removeEventListener("touchmove", mouse.mousemove);
			previous.removeEventListener("touchstart", mouse.mousedown);
			previous.removeEventListener("touchend", mouse.mouseup);
			previous.removeEventListener("touchcancel", mouse.mouseup);
			Mouse._unwatchRelease(mouse);
			Mouse.clearSourceEvents(mouse);
			mouse.button = -1;
		}
		mouse.element = element;
		const pixelRatio = Number(element.getAttribute("data-pixel-ratio"));
		mouse.pixelRatio = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
		element.addEventListener("mousemove", mouse.mousemove, { passive: true });
		element.addEventListener("mousedown", mouse.mousedown, { passive: true });
		element.addEventListener("mouseup", mouse.mouseup, { passive: true });
		element.addEventListener("wheel", mouse.mousewheel, { passive: false });
		element.addEventListener("touchmove", mouse.mousemove, { passive: false });
		element.addEventListener("touchstart", mouse.mousedown, { passive: false });
		element.addEventListener("touchend", mouse.mouseup, { passive: false });
		element.addEventListener("touchcancel", mouse.mouseup, { passive: false });
	}
	/**
	* Listens on the element's window for a release or blur that the element itself would miss.
	* @method _watchRelease
	* @private
	* @param {mouse} mouse
	*/
	static _watchRelease(mouse) {
		const element = mouse.element;
		const target = element.ownerDocument && element.ownerDocument.defaultView || (typeof window !== "undefined" ? window : null);
		const current = _releaseListeners.get(mouse);
		if (current && current.target === target) return;
		if (current) Mouse._unwatchRelease(mouse);
		if (!target || typeof target.addEventListener !== "function") return;
		const mouseup = function(event) {
			if (mouse.button === -1) Mouse._unwatchRelease(mouse);
			else if (mouse._touchId === null && event.button === mouse.button) mouse.mouseup(event);
		};
		const blur = function() {
			const touchId = mouse._touchId;
			Mouse._unwatchRelease(mouse);
			mouse._touchId = touchId;
			mouse.button = -1;
		};
		target.addEventListener("mouseup", mouseup, { passive: true });
		target.addEventListener("blur", blur);
		_releaseListeners.set(mouse, {
			target,
			mouseup,
			blur
		});
	}
	/**
	* Removes the window listeners added by `Mouse._watchRelease`, if any.
	* @method _unwatchRelease
	* @private
	* @param {mouse} mouse
	*/
	static _unwatchRelease(mouse) {
		mouse._touchId = null;
		const current = _releaseListeners.get(mouse);
		if (current) {
			current.target.removeEventListener("mouseup", current.mouseup);
			current.target.removeEventListener("blur", current.blur);
			_releaseListeners.delete(mouse);
		}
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
		const elementBounds = element.getBoundingClientRect();
		const rootNode = document.documentElement || document.body.parentNode || document.body;
		const scrollX = window.pageXOffset !== void 0 ? window.pageXOffset : rootNode.scrollLeft;
		const scrollY = window.pageYOffset !== void 0 ? window.pageYOffset : rootNode.scrollTop;
		const touches = event.changedTouches;
		let x;
		let y;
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
};

// src/constraint/MouseConstraint.js
/**
* The `Matter.MouseConstraint` module contains methods for creating mouse constraints.
* Mouse constraints are used for allowing user interaction, providing the ability to move bodies via the mouse or touch.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class MouseConstraint
*/
var MouseConstraint = class MouseConstraint {
	/**
	* Creates a new mouse constraint.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {engine} engine
	* @param {} options
	* @return {MouseConstraint} A new MouseConstraint
	*/
	constructor(engine, options) {
		let mouse = (engine ? engine.mouse : null) || (options ? options.mouse : null);
		if (!mouse) {
			if (engine && engine.render && engine.render.canvas) mouse = Mouse.create(engine.render.canvas);
			else if (options && options.element) mouse = Mouse.create(options.element);
			else {
				mouse = Mouse.create();
				Common.warn("MouseConstraint.create: options.mouse was undefined, options.element was undefined, may not function as expected");
			}
		}
		const constraint = Constraint.create({
			label: "Mouse Constraint",
			pointA: mouse.position,
			pointB: {
				x: 0,
				y: 0
			},
			length: .01,
			stiffness: .1,
			angularStiffness: 1,
			render: {
				strokeStyle: "#90EE90",
				lineWidth: 3
			}
		});
		const defaults = {
			type: "mouseConstraint",
			mouse,
			element: null,
			body: null,
			constraint,
			collisionFilter: {
				category: 1,
				mask: 4294967295,
				group: 0
			}
		};
		Object.assign(this, Common.extend(defaults, options));
		if (options && options.constraint && options.constraint !== constraint) this.constraint = Common.extend(constraint, options.constraint);
		Events.on(engine, "beforeUpdate", () => {
			const allBodies = Composite.allBodies(engine.world);
			MouseConstraint.update(this, allBodies);
			MouseConstraint._triggerEvents(this);
		});
	}
	/**
	* Creates a new mouse constraint.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {engine} engine
	* @param {} options
	* @return {MouseConstraint} A new MouseConstraint
	*/
	static create(engine, options) {
		return new MouseConstraint(engine, options);
	}
	/**
	* Updates the given mouse constraint.
	* @private
	* @method update
	* @param {MouseConstraint} mouseConstraint
	* @param {body[]} bodies
	*/
	static update(mouseConstraint, bodies) {
		const mouse = mouseConstraint.mouse;
		const constraint = mouseConstraint.constraint;
		let body = mouseConstraint.body;
		if (mouse.button === 0) {
			if (!constraint.bodyB) for (let i = 0; i < bodies.length; i++) {
				body = bodies[i];
				if (Bounds.contains(body.bounds, mouse.position) && Detector.canCollide(body.collisionFilter, mouseConstraint.collisionFilter)) for (let j = body.parts.length > 1 ? 1 : 0; j < body.parts.length; j++) {
					const part = body.parts[j];
					if (Vertices.contains(part.vertices, mouse.position)) {
						constraint.pointA = mouse.position;
						constraint.bodyB = mouseConstraint.body = body;
						constraint.pointB = {
							x: mouse.position.x - body.position.x,
							y: mouse.position.y - body.position.y
						};
						constraint.angleB = body.angle;
						Sleeping.set(body, false);
						Events.trigger(mouseConstraint, "startdrag", {
							mouse,
							body
						});
						break;
					}
				}
			}
			else {
				Sleeping.set(constraint.bodyB, false);
				constraint.pointA = mouse.position;
			}
		} else {
			constraint.bodyB = mouseConstraint.body = null;
			constraint.pointB = null;
			if (body) Events.trigger(mouseConstraint, "enddrag", {
				mouse,
				body
			});
		}
	}
	/**
	* Triggers mouse constraint events.
	* @method _triggerEvents
	* @private
	* @param {mouse} mouseConstraint
	*/
	static _triggerEvents(mouseConstraint) {
		const mouse = mouseConstraint.mouse;
		const mouseEvents = mouse.sourceEvents;
		if (mouseEvents.mousemove) Events.trigger(mouseConstraint, "mousemove", { mouse });
		if (mouseEvents.mousedown) Events.trigger(mouseConstraint, "mousedown", { mouse });
		if (mouseEvents.mouseup) Events.trigger(mouseConstraint, "mouseup", { mouse });
		Mouse.clearSourceEvents(mouse);
	}
};

// src/collision/Query.js
/**
* The `Matter.Query` module contains methods for performing collision queries.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Query
*/
var Query = class Query {
	/**
	* Returns a list of collisions between `body` and `bodies`.
	* @method collides
	* @param {body} body
	* @param {body[]} bodies
	* @return {collision[]} Collisions
	*/
	static collides(body, bodies) {
		const collisions = [];
		const bodiesLength = bodies.length;
		const bounds = body.bounds;
		const collides = Collision.collides;
		const overlaps = Bounds.overlaps;
		for (let i = 0; i < bodiesLength; i++) {
			const bodyA = bodies[i];
			const partsALength = bodyA.parts.length;
			const partsAStart = partsALength === 1 ? 0 : 1;
			if (overlaps(bodyA.bounds, bounds)) for (let j = partsAStart; j < partsALength; j++) {
				const part = bodyA.parts[j];
				if (overlaps(part.bounds, bounds)) {
					const collision = collides(part, body);
					if (collision) {
						collisions.push(collision);
						break;
					}
				}
			}
		}
		return collisions;
	}
	/**
	* Casts a ray segment against a set of bodies and returns all collisions, ray width is optional. Intersection points are not provided.
	* @method ray
	* @param {body[]} bodies
	* @param {vector} startPoint
	* @param {vector} endPoint
	* @param {number} [rayWidth]
	* @return {collision[]} Collisions
	*/
	static ray(bodies, startPoint, endPoint, rayWidth) {
		rayWidth = rayWidth || 1e-100;
		const rayAngle = Vector.angle(startPoint, endPoint);
		const rayLength = Vector.magnitude(Vector.sub(startPoint, endPoint));
		const rayX = (endPoint.x + startPoint.x) * .5;
		const rayY = (endPoint.y + startPoint.y) * .5;
		const ray = Bodies.rectangle(rayX, rayY, rayLength, rayWidth, { angle: rayAngle });
		const collisions = Query.collides(ray, bodies);
		for (let i = 0; i < collisions.length; i += 1) {
			const collision = collisions[i];
			collision.body = collision.bodyB = collision.bodyA;
		}
		return collisions;
	}
	/**
	* Returns all bodies whose bounds are inside (or outside if set) the given set of bounds, from the given set of bodies.
	* @method region
	* @param {body[]} bodies
	* @param {bounds} bounds
	* @param {bool} [outside=false]
	* @return {body[]} The bodies matching the query
	*/
	static region(bodies, bounds, outside) {
		const result = [];
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const overlaps = Bounds.overlaps(body.bounds, bounds);
			if (overlaps && !outside || !overlaps && outside) result.push(body);
		}
		return result;
	}
	/**
	* Returns all bodies whose vertices contain the given point, from the given set of bodies.
	* @method point
	* @param {body[]} bodies
	* @param {vector} point
	* @return {body[]} The bodies matching the query
	*/
	static point(bodies, point) {
		const result = [];
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			if (Bounds.contains(body.bounds, point)) for (let j = body.parts.length === 1 ? 0 : 1; j < body.parts.length; j++) {
				const part = body.parts[j];
				if (Bounds.contains(part.bounds, point) && Vertices.contains(part.vertices, point)) {
					result.push(body);
					break;
				}
			}
		}
		return result;
	}
};

// src/render/Render.js
/**
* The `Matter.Render` module is a lightweight, optional utility which provides a simple canvas based renderer for visualising instances of `Matter.Engine`.
* It is intended for development and debugging purposes, but may also be suitable for simple games.
* It includes a number of drawing options including wireframe, vector with support for sprites and viewports.
*
* @class Render
*/
var _requestAnimationFrame;
var _cancelAnimationFrame;
if (typeof window !== "undefined") {
	_requestAnimationFrame = window.requestAnimationFrame || window.webkitRequestAnimationFrame || window.mozRequestAnimationFrame || window.msRequestAnimationFrame || ((callback) => {
		window.setTimeout(() => {
			callback(Common.now());
		}, 1e3 / 60);
	});
	_cancelAnimationFrame = window.cancelAnimationFrame || window.mozCancelAnimationFrame || window.webkitCancelAnimationFrame || window.msCancelAnimationFrame;
}
var Render = class Render {
	static _goodFps = 30;
	static _goodDelta = 1e3 / 60;
	/**
	* Creates a new renderer. The options parameter is an object that specifies any properties you wish to override the defaults.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {object} [options]
	* @return {render} A new renderer
	*/
	constructor(options = {}) {
		const defaults = {
			engine: null,
			element: null,
			canvas: null,
			mouse: null,
			frameRequestId: null,
			timing: {
				historySize: 60,
				delta: 0,
				deltaHistory: [],
				lastTime: 0,
				lastTimestamp: 0,
				lastElapsed: 0,
				timestampElapsed: 0,
				timestampElapsedHistory: [],
				engineDeltaHistory: [],
				engineElapsedHistory: [],
				engineUpdatesHistory: [],
				elapsedHistory: []
			},
			options: {
				width: 800,
				height: 600,
				pixelRatio: 1,
				background: "#14151f",
				wireframeBackground: "#14151f",
				wireframeStrokeStyle: "#bbb",
				hasBounds: !!options.bounds,
				enabled: true,
				wireframes: true,
				showSleeping: true,
				showDebug: false,
				showStats: false,
				showBroadphase: false,
				showPerformance: false,
				showBounds: false,
				showVelocity: false,
				showCollisions: false,
				showSeparations: false,
				showAxes: false,
				showPositions: false,
				showAngleIndicator: false,
				showIds: false,
				showVertexNumbers: false,
				showConvexHulls: false,
				showInternalEdges: false,
				showMousePosition: false
			}
		};
		Object.assign(this, Common.extend(defaults, options));
		if (this.canvas) {
			this.canvas.width = this.options.width || this.canvas.width;
			this.canvas.height = this.options.height || this.canvas.height;
		}
		this.mouse = options.mouse;
		this.controller = Render;
		this.engine = options.engine;
		this.canvas = this.canvas || Render._createCanvas(this.options.width, this.options.height);
		this.context = this.canvas.getContext("2d");
		this.textures = {};
		this.bounds = this.bounds || {
			min: {
				x: 0,
				y: 0
			},
			max: {
				x: this.canvas.width,
				y: this.canvas.height
			}
		};
		if (this.options.pixelRatio !== 1) Render.setPixelRatio(this, this.options.pixelRatio);
		if (Common.isElement(this.element)) this.element.appendChild(this.canvas);
	}
	/**
	* Creates a new renderer. The options parameter is an object that specifies any properties you wish to override the defaults.
	* All properties have default values, and many are pre-calculated automatically based on other properties.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {object} [options]
	* @return {render} A new renderer
	*/
	static create(options) {
		return new Render(options);
	}
	/**
	* Continuously updates the render canvas on the `requestAnimationFrame` event.
	* @method run
	* @param {render} render
	*/
	static run(render) {
		(function loop(time) {
			render.frameRequestId = _requestAnimationFrame(loop);
			Render._updateTiming(render, time);
			Render.world(render, time);
			render.context.setTransform(render.options.pixelRatio, 0, 0, render.options.pixelRatio, 0, 0);
			if (render.options.showStats || render.options.showDebug) Render.stats(render, render.context, time);
			if (render.options.showPerformance || render.options.showDebug) Render.performance(render, render.context, time);
			render.context.setTransform(1, 0, 0, 1, 0, 0);
		})();
	}
	/**
	* Ends execution of `Render.run` on the given `render`, by canceling the animation frame request event loop.
	* @method stop
	* @param {render} render
	*/
	static stop(render) {
		_cancelAnimationFrame(render.frameRequestId);
	}
	/**
	* Sets the pixel ratio of the renderer and updates the canvas.
	* To automatically detect the correct ratio, pass the string `'auto'` for `pixelRatio`.
	* @method setPixelRatio
	* @param {render} render
	* @param {number} pixelRatio
	*/
	static setPixelRatio(render, pixelRatio) {
		const options = render.options;
		const canvas = render.canvas;
		if (pixelRatio === "auto") pixelRatio = Render._getPixelRatio(canvas);
		options.pixelRatio = pixelRatio;
		canvas.setAttribute("data-pixel-ratio", pixelRatio);
		canvas.width = options.width * pixelRatio;
		canvas.height = options.height * pixelRatio;
		canvas.style.width = `${options.width}px`;
		canvas.style.height = `${options.height}px`;
	}
	/**
	* Sets the render `width` and `height`.
	*
	* Updates the canvas accounting for `render.options.pixelRatio`.
	*
	* Updates the bottom right render bound `render.bounds.max` relative to the provided `width` and `height`.
	* The top left render bound `render.bounds.min` isn't changed.
	*
	* Follow this call with `Render.lookAt` if you need to change the render bounds.
	*
	* See also `Render.setPixelRatio`.
	* @method setSize
	* @param {render} render
	* @param {number} width The width (in CSS pixels)
	* @param {number} height The height (in CSS pixels)
	*/
	static setSize(render, width, height) {
		render.options.width = width;
		render.options.height = height;
		render.bounds.max.x = render.bounds.min.x + width;
		render.bounds.max.y = render.bounds.min.y + height;
		if (render.options.pixelRatio !== 1) Render.setPixelRatio(render, render.options.pixelRatio);
		else {
			render.canvas.width = width;
			render.canvas.height = height;
		}
	}
	/**
	* Positions and sizes the viewport around the given object bounds.
	* Objects must have at least one of the following properties:
	* - `object.bounds`
	* - `object.position`
	* - `object.min` and `object.max`
	* - `object.x` and `object.y`
	* @method lookAt
	* @param {render} render
	* @param {object[]} objects
	* @param {vector} [padding]
	* @param {bool} [center=true]
	*/
	static lookAt(render, objects, padding, center = true) {
		objects = Array.isArray(objects) ? objects : [objects];
		padding = padding || {
			x: 0,
			y: 0
		};
		const bounds = {
			min: {
				x: Infinity,
				y: Infinity
			},
			max: {
				x: -Infinity,
				y: -Infinity
			}
		};
		for (let i = 0; i < objects.length; i += 1) {
			const object = objects[i];
			const min = object.bounds ? object.bounds.min : object.min || object.position || object;
			const max = object.bounds ? object.bounds.max : object.max || object.position || object;
			if (min && max) {
				if (min.x < bounds.min.x) bounds.min.x = min.x;
				if (max.x > bounds.max.x) bounds.max.x = max.x;
				if (min.y < bounds.min.y) bounds.min.y = min.y;
				if (max.y > bounds.max.y) bounds.max.y = max.y;
			}
		}
		const width = bounds.max.x - bounds.min.x + 2 * padding.x;
		const height = bounds.max.y - bounds.min.y + 2 * padding.y;
		const viewHeight = render.canvas.height;
		const outerRatio = render.canvas.width / viewHeight;
		const innerRatio = width / height;
		let scaleX = 1;
		let scaleY = 1;
		if (innerRatio > outerRatio) scaleY = innerRatio / outerRatio;
		else scaleX = outerRatio / innerRatio;
		render.options.hasBounds = true;
		render.bounds.min.x = bounds.min.x;
		render.bounds.max.x = bounds.min.x + width * scaleX;
		render.bounds.min.y = bounds.min.y;
		render.bounds.max.y = bounds.min.y + height * scaleY;
		if (center) {
			render.bounds.min.x += width * .5 - width * scaleX * .5;
			render.bounds.max.x += width * .5 - width * scaleX * .5;
			render.bounds.min.y += height * .5 - height * scaleY * .5;
			render.bounds.max.y += height * .5 - height * scaleY * .5;
		}
		render.bounds.min.x -= padding.x;
		render.bounds.max.x -= padding.x;
		render.bounds.min.y -= padding.y;
		render.bounds.max.y -= padding.y;
		if (render.mouse) {
			Mouse.setScale(render.mouse, {
				x: (render.bounds.max.x - render.bounds.min.x) / render.canvas.width,
				y: (render.bounds.max.y - render.bounds.min.y) / render.canvas.height
			});
			Mouse.setOffset(render.mouse, render.bounds.min);
		}
	}
	/**
	* Applies viewport transforms based on `render.bounds` to a render context.
	* @method startViewTransform
	* @param {render} render
	*/
	static startViewTransform(render) {
		const boundsWidth = render.bounds.max.x - render.bounds.min.x;
		const boundsHeight = render.bounds.max.y - render.bounds.min.y;
		const boundsScaleX = boundsWidth / render.options.width;
		const boundsScaleY = boundsHeight / render.options.height;
		render.context.setTransform(render.options.pixelRatio / boundsScaleX, 0, 0, render.options.pixelRatio / boundsScaleY, 0, 0);
		render.context.translate(-render.bounds.min.x, -render.bounds.min.y);
	}
	/**
	* Resets all transforms on the render context.
	* @method endViewTransform
	* @param {render} render
	*/
	static endViewTransform(render) {
		render.context.setTransform(render.options.pixelRatio, 0, 0, render.options.pixelRatio, 0, 0);
	}
	/**
	* Renders the given `engine`'s world composite.
	* This is the entry point for all rendering and should be called every time the scene changes.
	* @method world
	* @param {render} render
	*/
	static world(render, time) {
		const startTime = Common.now();
		const engine = render.engine;
		const world = engine.world;
		const canvas = render.canvas;
		const context = render.context;
		const options = render.options;
		const timing = render.timing;
		const allBodies = Composite.allBodies(world);
		const allConstraints = Composite.allConstraints(world);
		const background = options.wireframes ? options.wireframeBackground : options.background;
		let bodies = [];
		let constraints = [];
		let i;
		const event = { timestamp: engine.timing.timestamp };
		Events.trigger(render, "beforeRender", event);
		if (render.currentBackground !== background) Render._applyBackground(render, background);
		context.globalCompositeOperation = "source-in";
		context.fillStyle = "transparent";
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.globalCompositeOperation = "source-over";
		if (options.hasBounds) {
			for (i = 0; i < allBodies.length; i++) {
				const body = allBodies[i];
				if (Bounds.overlaps(body.bounds, render.bounds)) bodies.push(body);
			}
			for (i = 0; i < allConstraints.length; i++) {
				const constraint = allConstraints[i];
				const bodyA = constraint.bodyA;
				const bodyB = constraint.bodyB;
				let pointAWorld = constraint.pointA;
				let pointBWorld = constraint.pointB;
				if (bodyA) pointAWorld = Vector.add(bodyA.position, constraint.pointA);
				if (bodyB) pointBWorld = Vector.add(bodyB.position, constraint.pointB);
				if (!pointAWorld || !pointBWorld) continue;
				if (Bounds.contains(render.bounds, pointAWorld) || Bounds.contains(render.bounds, pointBWorld)) constraints.push(constraint);
			}
			Render.startViewTransform(render);
			if (render.mouse) {
				Mouse.setScale(render.mouse, {
					x: (render.bounds.max.x - render.bounds.min.x) / render.options.width,
					y: (render.bounds.max.y - render.bounds.min.y) / render.options.height
				});
				Mouse.setOffset(render.mouse, render.bounds.min);
			}
		} else {
			constraints = allConstraints;
			bodies = allBodies;
			if (render.options.pixelRatio !== 1) render.context.setTransform(render.options.pixelRatio, 0, 0, render.options.pixelRatio, 0, 0);
		}
		if (!options.wireframes || engine.enableSleeping && options.showSleeping) Render.bodies(render, bodies, context);
		else {
			if (options.showConvexHulls) Render.bodyConvexHulls(render, bodies, context);
			Render.bodyWireframes(render, bodies, context);
		}
		if (options.showBounds || options.showBroadphase) Render.bodyBounds(render, bodies, context);
		if (options.showAxes || options.showAngleIndicator) Render.bodyAxes(render, bodies, context);
		if (options.showPositions) Render.bodyPositions(render, bodies, context);
		if (options.showVelocity) Render.bodyVelocity(render, bodies, context);
		if (options.showIds) Render.bodyIds(render, bodies, context);
		if (options.showSeparations) Render.separations(render, engine.pairs.list, context);
		if (options.showCollisions) Render.collisions(render, engine.pairs.list, context);
		if (options.showVertexNumbers) Render.vertexNumbers(render, bodies, context);
		if (options.showMousePosition) Render.mousePosition(render, render.mouse, context);
		Render.constraints(constraints, context);
		if (options.hasBounds) Render.endViewTransform(render);
		Events.trigger(render, "afterRender", event);
		timing.lastElapsed = Common.now() - startTime;
	}
	/**
	* Renders statistics about the engine and world useful for debugging.
	* @private
	* @method stats
	* @param {render} render
	* @param {RenderingContext} context
	* @param {Number} time
	*/
	static stats(render, context, time) {
		const engine = render.engine;
		const world = engine.world;
		const bodies = Composite.allBodies(world);
		const width = 55;
		const height = 44;
		const y = 0;
		let parts = 0;
		let x = 0;
		for (let i = 0; i < bodies.length; i += 1) parts += bodies[i].parts.length;
		const sections = {
			"Part": parts,
			"Body": bodies.length,
			"Cons": Composite.allConstraints(world).length,
			"Comp": Composite.allComposites(world).length,
			"Pair": engine.pairs.list.length
		};
		context.fillStyle = "#0e0f19";
		context.fillRect(x, y, width * 5.5, height);
		context.font = "12px Arial";
		context.textBaseline = "top";
		context.textAlign = "right";
		for (const key in sections) {
			const section = sections[key];
			context.fillStyle = "#aaa";
			context.fillText(key, x + width, 8);
			context.fillStyle = "#eee";
			context.fillText(section, x + width, 26);
			x += width;
		}
	}
	/**
	* Renders engine and render performance information.
	* @private
	* @method performance
	* @param {render} render
	* @param {RenderingContext} context
	*/
	static performance(render, context) {
		const engine = render.engine;
		const timing = render.timing;
		const deltaHistory = timing.deltaHistory;
		const elapsedHistory = timing.elapsedHistory;
		const timestampElapsedHistory = timing.timestampElapsedHistory;
		const engineDeltaHistory = timing.engineDeltaHistory;
		const engineUpdatesHistory = timing.engineUpdatesHistory;
		const engineElapsedHistory = timing.engineElapsedHistory;
		const lastEngineUpdatesPerFrame = engine.timing.lastUpdatesPerFrame;
		const lastEngineDelta = engine.timing.lastDelta;
		const deltaMean = Render._mean(deltaHistory);
		const elapsedMean = Render._mean(elapsedHistory);
		const engineDeltaMean = Render._mean(engineDeltaHistory);
		const engineUpdatesMean = Render._mean(engineUpdatesHistory);
		const engineElapsedMean = Render._mean(engineElapsedHistory);
		const rateMean = Render._mean(timestampElapsedHistory) / deltaMean || 0;
		const neededUpdatesPerFrame = Math.round(deltaMean / lastEngineDelta);
		const fps = 1e3 / deltaMean || 0;
		const graphHeight = 4;
		const width = 60;
		const height = 34;
		const x = 10;
		const y = 69;
		context.fillStyle = "#0e0f19";
		context.fillRect(0, 50, 442, height);
		Render.status(context, x, y, width, graphHeight, deltaHistory.length, `${Math.round(fps)} fps`, fps / Render._goodFps, (i) => deltaHistory[i] / deltaMean - 1);
		Render.status(context, 82, y, width, graphHeight, engineDeltaHistory.length, `${lastEngineDelta.toFixed(2)} dt`, Render._goodDelta / lastEngineDelta, (i) => engineDeltaHistory[i] / engineDeltaMean - 1);
		Render.status(context, 154, y, width, graphHeight, engineUpdatesHistory.length, `${lastEngineUpdatesPerFrame} upf`, Math.pow(Common.clamp(engineUpdatesMean / neededUpdatesPerFrame || 1, 0, 1), 4), (i) => engineUpdatesHistory[i] / engineUpdatesMean - 1);
		Render.status(context, 226, y, width, graphHeight, engineElapsedHistory.length, `${engineElapsedMean.toFixed(2)} ut`, 1 - lastEngineUpdatesPerFrame * engineElapsedMean / Render._goodFps, (i) => engineElapsedHistory[i] / engineElapsedMean - 1);
		Render.status(context, 298, y, width, graphHeight, elapsedHistory.length, `${elapsedMean.toFixed(2)} rt`, 1 - elapsedMean / Render._goodFps, (i) => elapsedHistory[i] / elapsedMean - 1);
		Render.status(context, 370, y, width, graphHeight, timestampElapsedHistory.length, `${rateMean.toFixed(2)} x`, rateMean * rateMean * rateMean, (i) => (timestampElapsedHistory[i] / deltaHistory[i] / rateMean || 0) - 1);
	}
	/**
	* Renders a label, indicator and a chart.
	* @private
	* @method status
	* @param {RenderingContext} context
	* @param {number} x
	* @param {number} y
	* @param {number} width
	* @param {number} height
	* @param {number} count
	* @param {string} label
	* @param {string} indicator
	* @param {function} plotY
	*/
	static status(context, x, y, width, height, count, label, indicator, plotY) {
		context.strokeStyle = "#888";
		context.fillStyle = "#444";
		context.lineWidth = 1;
		context.fillRect(x, y + 7, width, 1);
		context.beginPath();
		context.moveTo(x, y + 7 - height * Common.clamp(.4 * plotY(0), -2, 2));
		for (let i = 0; i < width; i += 1) context.lineTo(x + i, y + 7 - (i < count ? height * Common.clamp(.4 * plotY(i), -2, 2) : 0));
		context.stroke();
		context.fillStyle = `hsl(${Common.clamp(25 + 95 * indicator, 0, 120)},100%,60%)`;
		context.fillRect(x, y - 7, 4, 4);
		context.font = "12px Arial";
		context.textBaseline = "middle";
		context.textAlign = "right";
		context.fillStyle = "#eee";
		context.fillText(label, x + width, y - 5);
	}
	/**
	* Description
	* @private
	* @method constraints
	* @param {constraint[]} constraints
	* @param {RenderingContext} context
	*/
	static constraints(constraints, context) {
		const c = context;
		for (let i = 0; i < constraints.length; i++) {
			const constraint = constraints[i];
			if (!constraint.render.visible || !constraint.pointA || !constraint.pointB) continue;
			const bodyA = constraint.bodyA;
			const bodyB = constraint.bodyB;
			let start;
			let end;
			if (bodyA) start = Vector.add(bodyA.position, constraint.pointA);
			else start = constraint.pointA;
			if (constraint.render.type === "pin") {
				c.beginPath();
				c.arc(start.x, start.y, 3, 0, 2 * Math.PI);
				c.closePath();
			} else {
				if (bodyB) end = Vector.add(bodyB.position, constraint.pointB);
				else end = constraint.pointB;
				c.beginPath();
				c.moveTo(start.x, start.y);
				if (constraint.render.type === "spring") {
					const delta = Vector.sub(end, start);
					const normal = Vector.perp(Vector.normalise(delta));
					const coils = Math.ceil(Common.clamp(constraint.length / 5, 12, 20));
					let offset;
					for (let j = 1; j < coils; j += 1) {
						offset = j % 2 === 0 ? 1 : -1;
						c.lineTo(start.x + delta.x * (j / coils) + normal.x * offset * 4, start.y + delta.y * (j / coils) + normal.y * offset * 4);
					}
				}
				c.lineTo(end.x, end.y);
			}
			if (constraint.render.lineWidth) {
				c.lineWidth = constraint.render.lineWidth;
				c.strokeStyle = constraint.render.strokeStyle;
				c.stroke();
			}
			if (constraint.render.anchors) {
				c.fillStyle = constraint.render.strokeStyle;
				c.beginPath();
				c.arc(start.x, start.y, 3, 0, 2 * Math.PI);
				c.arc(end.x, end.y, 3, 0, 2 * Math.PI);
				c.closePath();
				c.fill();
			}
		}
	}
	/**
	* Description
	* @private
	* @method bodies
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodies(render, bodies, context) {
		const c = context;
		const options = render.options;
		const showInternalEdges = options.showInternalEdges || !options.wireframes;
		let body;
		let part;
		let i;
		let k;
		for (i = 0; i < bodies.length; i++) {
			body = bodies[i];
			if (!body.render.visible) continue;
			for (k = body.parts.length > 1 ? 1 : 0; k < body.parts.length; k++) {
				part = body.parts[k];
				if (!part.render.visible) continue;
				if (options.showSleeping && body.isSleeping) c.globalAlpha = .5 * part.render.opacity;
				else if (part.render.opacity !== 1) c.globalAlpha = part.render.opacity;
				if (part.render.sprite && part.render.sprite.texture && !options.wireframes) {
					const sprite = part.render.sprite;
					const texture = Render._getTexture(render, sprite.texture);
					c.translate(part.position.x, part.position.y);
					c.rotate(part.angle);
					c.drawImage(texture, texture.width * -sprite.xOffset * sprite.xScale, texture.height * -sprite.yOffset * sprite.yScale, texture.width * sprite.xScale, texture.height * sprite.yScale);
					c.rotate(-part.angle);
					c.translate(-part.position.x, -part.position.y);
				} else {
					if (part.circleRadius) {
						c.beginPath();
						c.arc(part.position.x, part.position.y, part.circleRadius, 0, 2 * Math.PI);
					} else {
						c.beginPath();
						c.moveTo(part.vertices[0].x, part.vertices[0].y);
						for (let j = 1; j < part.vertices.length; j++) {
							if (!part.vertices[j - 1].isInternal || showInternalEdges) c.lineTo(part.vertices[j].x, part.vertices[j].y);
							else c.moveTo(part.vertices[j].x, part.vertices[j].y);
							if (part.vertices[j].isInternal && !showInternalEdges) c.moveTo(part.vertices[(j + 1) % part.vertices.length].x, part.vertices[(j + 1) % part.vertices.length].y);
						}
						c.lineTo(part.vertices[0].x, part.vertices[0].y);
						c.closePath();
					}
					if (!options.wireframes) {
						c.fillStyle = part.render.fillStyle;
						if (part.render.lineWidth) {
							c.lineWidth = part.render.lineWidth;
							c.strokeStyle = part.render.strokeStyle;
							c.stroke();
						}
						c.fill();
					} else {
						c.lineWidth = 1;
						c.strokeStyle = render.options.wireframeStrokeStyle;
						c.stroke();
					}
				}
				c.globalAlpha = 1;
			}
		}
	}
	/**
	* Optimised method for drawing body wireframes in one pass
	* @private
	* @method bodyWireframes
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyWireframes(render, bodies, context) {
		const c = context;
		const showInternalEdges = render.options.showInternalEdges;
		let body;
		let part;
		let i;
		let j;
		let k;
		c.beginPath();
		for (i = 0; i < bodies.length; i++) {
			body = bodies[i];
			if (!body.render.visible) continue;
			for (k = body.parts.length > 1 ? 1 : 0; k < body.parts.length; k++) {
				part = body.parts[k];
				c.moveTo(part.vertices[0].x, part.vertices[0].y);
				for (j = 1; j < part.vertices.length; j++) {
					if (!part.vertices[j - 1].isInternal || showInternalEdges) c.lineTo(part.vertices[j].x, part.vertices[j].y);
					else c.moveTo(part.vertices[j].x, part.vertices[j].y);
					if (part.vertices[j].isInternal && !showInternalEdges) c.moveTo(part.vertices[(j + 1) % part.vertices.length].x, part.vertices[(j + 1) % part.vertices.length].y);
				}
				c.lineTo(part.vertices[0].x, part.vertices[0].y);
			}
		}
		c.lineWidth = 1;
		c.strokeStyle = render.options.wireframeStrokeStyle;
		c.stroke();
	}
	/**
	* Optimised method for drawing body convex hull wireframes in one pass
	* @private
	* @method bodyConvexHulls
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyConvexHulls(render, bodies, context) {
		const c = context;
		let body;
		let i;
		let j;
		c.beginPath();
		for (i = 0; i < bodies.length; i++) {
			body = bodies[i];
			if (!body.render.visible || body.parts.length === 1) continue;
			c.moveTo(body.vertices[0].x, body.vertices[0].y);
			for (j = 1; j < body.vertices.length; j++) c.lineTo(body.vertices[j].x, body.vertices[j].y);
			c.lineTo(body.vertices[0].x, body.vertices[0].y);
		}
		c.lineWidth = 1;
		c.strokeStyle = "rgba(255,255,255,0.2)";
		c.stroke();
	}
	/**
	* Renders body vertex numbers.
	* @private
	* @method vertexNumbers
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static vertexNumbers(render, bodies, context) {
		const c = context;
		let i;
		let j;
		let k;
		for (i = 0; i < bodies.length; i++) {
			const parts = bodies[i].parts;
			for (k = parts.length > 1 ? 1 : 0; k < parts.length; k++) {
				const part = parts[k];
				for (j = 0; j < part.vertices.length; j++) {
					c.fillStyle = "rgba(255,255,255,0.2)";
					c.fillText(`${i}_${j}`, part.position.x + (part.vertices[j].x - part.position.x) * .8, part.position.y + (part.vertices[j].y - part.position.y) * .8);
				}
			}
		}
	}
	/**
	* Renders mouse position.
	* @private
	* @method mousePosition
	* @param {render} render
	* @param {mouse} mouse
	* @param {RenderingContext} context
	*/
	static mousePosition(render, mouse, context) {
		const c = context;
		c.fillStyle = "rgba(255,255,255,0.8)";
		c.fillText(`${mouse.position.x}  ${mouse.position.y}`, mouse.position.x + 5, mouse.position.y - 5);
	}
	/**
	* Draws body bounds
	* @private
	* @method bodyBounds
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyBounds(render, bodies, context) {
		const c = context;
		const options = render.options;
		c.beginPath();
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			if (body.render.visible) {
				const parts = body.parts;
				const start = options.showBroadphase || parts.length === 1 ? 0 : 1;
				const end = options.showBroadphase && !options.showBounds ? 1 : parts.length;
				for (let j = start; j < end; j++) {
					const part = parts[j];
					c.rect(part.bounds.min.x, part.bounds.min.y, part.bounds.max.x - part.bounds.min.x, part.bounds.max.y - part.bounds.min.y);
				}
			}
		}
		if (options.wireframes) c.strokeStyle = "rgba(255,255,255,0.08)";
		else c.strokeStyle = "rgba(0,0,0,0.1)";
		c.lineWidth = 1;
		c.stroke();
	}
	/**
	* Draws body angle indicators and axes
	* @private
	* @method bodyAxes
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyAxes(render, bodies, context) {
		const c = context;
		const options = render.options;
		let part;
		let i;
		let j;
		let k;
		c.beginPath();
		for (i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			const parts = body.parts;
			if (!body.render.visible) continue;
			if (options.showAxes) for (j = parts.length > 1 ? 1 : 0; j < parts.length; j++) {
				part = parts[j];
				for (k = 0; k < part.axes.length; k++) {
					const axis = part.axes[k];
					c.moveTo(part.position.x, part.position.y);
					c.lineTo(part.position.x + axis.x * 20, part.position.y + axis.y * 20);
				}
			}
			else for (j = parts.length > 1 ? 1 : 0; j < parts.length; j++) {
				part = parts[j];
				for (k = 0; k < part.axes.length; k++) {
					c.moveTo(part.position.x, part.position.y);
					c.lineTo((part.vertices[0].x + part.vertices[part.vertices.length - 1].x) / 2, (part.vertices[0].y + part.vertices[part.vertices.length - 1].y) / 2);
				}
			}
		}
		if (options.wireframes) {
			c.strokeStyle = "indianred";
			c.lineWidth = 1;
		} else {
			c.strokeStyle = "rgba(255, 255, 255, 0.4)";
			c.globalCompositeOperation = "overlay";
			c.lineWidth = 2;
		}
		c.stroke();
		c.globalCompositeOperation = "source-over";
	}
	/**
	* Draws body positions
	* @private
	* @method bodyPositions
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyPositions(render, bodies, context) {
		const c = context;
		const options = render.options;
		let body;
		let part;
		let i;
		let k;
		c.beginPath();
		for (i = 0; i < bodies.length; i++) {
			body = bodies[i];
			if (!body.render.visible) continue;
			for (k = 0; k < body.parts.length; k++) {
				part = body.parts[k];
				c.arc(part.position.x, part.position.y, 3, 0, 2 * Math.PI, false);
				c.closePath();
			}
		}
		if (options.wireframes) c.fillStyle = "indianred";
		else c.fillStyle = "rgba(0,0,0,0.5)";
		c.fill();
		c.beginPath();
		for (i = 0; i < bodies.length; i++) {
			body = bodies[i];
			if (body.render.visible) {
				c.arc(body.positionPrev.x, body.positionPrev.y, 2, 0, 2 * Math.PI, false);
				c.closePath();
			}
		}
		c.fillStyle = "rgba(255,165,0,0.8)";
		c.fill();
	}
	/**
	* Draws body velocity
	* @private
	* @method bodyVelocity
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyVelocity(render, bodies, context) {
		const c = context;
		c.beginPath();
		for (let i = 0; i < bodies.length; i++) {
			const body = bodies[i];
			if (!body.render.visible) continue;
			const velocity = Body.getVelocity(body);
			c.moveTo(body.position.x, body.position.y);
			c.lineTo(body.position.x + velocity.x, body.position.y + velocity.y);
		}
		c.lineWidth = 3;
		c.strokeStyle = "cornflowerblue";
		c.stroke();
	}
	/**
	* Draws body ids
	* @private
	* @method bodyIds
	* @param {render} render
	* @param {body[]} bodies
	* @param {RenderingContext} context
	*/
	static bodyIds(render, bodies, context) {
		const c = context;
		let i;
		let j;
		for (i = 0; i < bodies.length; i++) {
			if (!bodies[i].render.visible) continue;
			const parts = bodies[i].parts;
			for (j = parts.length > 1 ? 1 : 0; j < parts.length; j++) {
				const part = parts[j];
				c.font = "12px Arial";
				c.fillStyle = "rgba(255,255,255,0.5)";
				c.fillText(part.id, part.position.x + 10, part.position.y - 10);
			}
		}
	}
	/**
	* Description
	* @private
	* @method collisions
	* @param {render} render
	* @param {pair[]} pairs
	* @param {RenderingContext} context
	*/
	static collisions(render, pairs, context) {
		const c = context;
		const options = render.options;
		let pair;
		let collision;
		let i;
		let j;
		c.beginPath();
		for (i = 0; i < pairs.length; i++) {
			pair = pairs[i];
			if (!pair.isActive) continue;
			collision = pair.collision;
			for (j = 0; j < pair.contactCount; j++) {
				const vertex = pair.contacts[j].vertex;
				c.rect(vertex.x - 1.5, vertex.y - 1.5, 3.5, 3.5);
			}
		}
		if (options.wireframes) c.fillStyle = "rgba(255,255,255,0.7)";
		else c.fillStyle = "orange";
		c.fill();
		c.beginPath();
		for (i = 0; i < pairs.length; i++) {
			pair = pairs[i];
			if (!pair.isActive) continue;
			collision = pair.collision;
			if (pair.contactCount > 0) {
				let normalPosX = pair.contacts[0].vertex.x;
				let normalPosY = pair.contacts[0].vertex.y;
				if (pair.contactCount === 2) {
					normalPosX = (pair.contacts[0].vertex.x + pair.contacts[1].vertex.x) / 2;
					normalPosY = (pair.contacts[0].vertex.y + pair.contacts[1].vertex.y) / 2;
				}
				if (collision.bodyB === collision.supports[0].body || collision.bodyA.isStatic === true) c.moveTo(normalPosX - collision.normal.x * 8, normalPosY - collision.normal.y * 8);
				else c.moveTo(normalPosX + collision.normal.x * 8, normalPosY + collision.normal.y * 8);
				c.lineTo(normalPosX, normalPosY);
			}
		}
		if (options.wireframes) c.strokeStyle = "rgba(255,165,0,0.7)";
		else c.strokeStyle = "orange";
		c.lineWidth = 1;
		c.stroke();
	}
	/**
	* Description
	* @private
	* @method separations
	* @param {render} render
	* @param {pair[]} pairs
	* @param {RenderingContext} context
	*/
	static separations(render, pairs, context) {
		const c = context;
		const options = render.options;
		let pair;
		let collision;
		let bodyA;
		let bodyB;
		let i;
		c.beginPath();
		for (i = 0; i < pairs.length; i++) {
			pair = pairs[i];
			if (!pair.isActive) continue;
			collision = pair.collision;
			bodyA = collision.bodyA;
			bodyB = collision.bodyB;
			let k = 1;
			if (!bodyB.isStatic && !bodyA.isStatic) k = .5;
			if (bodyB.isStatic) k = 0;
			c.moveTo(bodyB.position.x, bodyB.position.y);
			c.lineTo(bodyB.position.x - collision.penetration.x * k, bodyB.position.y - collision.penetration.y * k);
			k = 1;
			if (!bodyB.isStatic && !bodyA.isStatic) k = .5;
			if (bodyA.isStatic) k = 0;
			c.moveTo(bodyA.position.x, bodyA.position.y);
			c.lineTo(bodyA.position.x + collision.penetration.x * k, bodyA.position.y + collision.penetration.y * k);
		}
		if (options.wireframes) c.strokeStyle = "rgba(255,165,0,0.5)";
		else c.strokeStyle = "orange";
		c.stroke();
	}
	/**
	* Description
	* @private
	* @method inspector
	* @param {inspector} inspector
	* @param {RenderingContext} context
	*/
	static inspector(inspector, context) {
		const selected = inspector.selected;
		const render = inspector.render;
		const options = render.options;
		let bounds;
		if (options.hasBounds) {
			const boundsWidth = render.bounds.max.x - render.bounds.min.x;
			const boundsHeight = render.bounds.max.y - render.bounds.min.y;
			const boundsScaleX = boundsWidth / render.options.width;
			const boundsScaleY = boundsHeight / render.options.height;
			context.scale(1 / boundsScaleX, 1 / boundsScaleY);
			context.translate(-render.bounds.min.x, -render.bounds.min.y);
		}
		for (let i = 0; i < selected.length; i++) {
			const item = selected[i].data;
			context.translate(.5, .5);
			context.lineWidth = 1;
			context.strokeStyle = "rgba(255,165,0,0.9)";
			context.setLineDash([1, 2]);
			switch (item.type) {
				case "body":
					bounds = item.bounds;
					context.beginPath();
					context.rect(Math.floor(bounds.min.x - 3), Math.floor(bounds.min.y - 3), Math.floor(bounds.max.x - bounds.min.x + 6), Math.floor(bounds.max.y - bounds.min.y + 6));
					context.closePath();
					context.stroke();
					break;
				case "constraint": {
					let point = item.pointA;
					if (item.bodyA) point = item.pointB;
					context.beginPath();
					context.arc(point.x, point.y, 10, 0, 2 * Math.PI);
					context.closePath();
					context.stroke();
					break;
				}
			}
			context.setLineDash([]);
			context.translate(-.5, -.5);
		}
		if (inspector.selectStart !== null) {
			context.translate(.5, .5);
			context.lineWidth = 1;
			context.strokeStyle = "rgba(255,165,0,0.6)";
			context.fillStyle = "rgba(255,165,0,0.1)";
			bounds = inspector.selectBounds;
			context.beginPath();
			context.rect(Math.floor(bounds.min.x), Math.floor(bounds.min.y), Math.floor(bounds.max.x - bounds.min.x), Math.floor(bounds.max.y - bounds.min.y));
			context.closePath();
			context.stroke();
			context.fill();
			context.translate(-.5, -.5);
		}
		if (options.hasBounds) context.setTransform(1, 0, 0, 1, 0, 0);
	}
	/**
	* Updates render timing.
	* @method _updateTiming
	* @private
	* @param {render} render
	* @param {number} time
	*/
	static _updateTiming(render, time) {
		const engine = render.engine;
		const timing = render.timing;
		const historySize = timing.historySize;
		const timestamp = engine.timing.timestamp;
		timing.delta = time - timing.lastTime || Render._goodDelta;
		timing.lastTime = time;
		timing.timestampElapsed = timestamp - timing.lastTimestamp || 0;
		timing.lastTimestamp = timestamp;
		timing.deltaHistory.unshift(timing.delta);
		timing.deltaHistory.length = Math.min(timing.deltaHistory.length, historySize);
		timing.engineDeltaHistory.unshift(engine.timing.lastDelta);
		timing.engineDeltaHistory.length = Math.min(timing.engineDeltaHistory.length, historySize);
		timing.timestampElapsedHistory.unshift(timing.timestampElapsed);
		timing.timestampElapsedHistory.length = Math.min(timing.timestampElapsedHistory.length, historySize);
		timing.engineUpdatesHistory.unshift(engine.timing.lastUpdatesPerFrame);
		timing.engineUpdatesHistory.length = Math.min(timing.engineUpdatesHistory.length, historySize);
		timing.engineElapsedHistory.unshift(engine.timing.lastElapsed);
		timing.engineElapsedHistory.length = Math.min(timing.engineElapsedHistory.length, historySize);
		timing.elapsedHistory.unshift(timing.lastElapsed);
		timing.elapsedHistory.length = Math.min(timing.elapsedHistory.length, historySize);
	}
	/**
	* Returns the mean value of the given numbers.
	* @method _mean
	* @private
	* @param {Number[]} values
	* @return {Number} the mean of given values
	*/
	static _mean(values) {
		let result = 0;
		for (let i = 0; i < values.length; i += 1) result += values[i];
		return result / values.length || 0;
	}
	/**
	* @method _createCanvas
	* @private
	* @param {} width
	* @param {} height
	* @return canvas
	*/
	static _createCanvas(width, height) {
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		canvas.oncontextmenu = () => false;
		canvas.onselectstart = () => false;
		return canvas;
	}
	/**
	* Gets the pixel ratio of the canvas.
	* @method _getPixelRatio
	* @private
	* @param {HTMLElement} canvas
	* @return {Number} pixel ratio
	*/
	static _getPixelRatio(canvas) {
		const context = canvas.getContext("2d");
		return (window.devicePixelRatio || 1) / (context.webkitBackingStorePixelRatio || context.mozBackingStorePixelRatio || context.msBackingStorePixelRatio || context.oBackingStorePixelRatio || context.backingStorePixelRatio || 1);
	}
	/**
	* Gets the requested texture (an Image) via its path
	* @method _getTexture
	* @private
	* @param {render} render
	* @param {string} imagePath
	* @return {Image} texture
	*/
	static _getTexture(render, imagePath) {
		let image = render.textures[imagePath];
		if (image) return image;
		image = render.textures[imagePath] = new Image();
		image.src = imagePath;
		return image;
	}
	/**
	* Applies the background to the canvas using CSS.
	* @method applyBackground
	* @private
	* @param {render} render
	* @param {string} background
	*/
	static _applyBackground(render, background) {
		let cssBackground = background;
		if (/(jpg|gif|png)$/.test(background)) cssBackground = `url(${background})`;
		render.canvas.style.background = cssBackground;
		render.canvas.style.backgroundSize = "contain";
		render.currentBackground = background;
	}
};

// src/core/Runner.js
/**
* The `Matter.Runner` module is an optional utility that provides a game loop for running a `Matter.Engine` inside a browser environment.
* A runner will continuously update a `Matter.Engine` whilst synchronising engine updates with the browser frame rate.
* This runner favours a smoother user experience over perfect time keeping.
* This runner is optional and is used for development and debugging but could be useful as a starting point for implementing some games and experiences.
* Alternatively see `Engine.update` to step the engine directly inside your own game loop implementation as may be needed inside other environments.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Runner
*/
var Runner = class Runner {
	static _maxFrameDelta = 1e3 / 15;
	static _frameDeltaFallback = 1e3 / 60;
	static _timeBufferMargin = 1.5;
	static _elapsedNextEstimate = 1;
	static _smoothingLowerBound = .1;
	static _smoothingUpperBound = .9;
	/**
	* Creates a new Runner.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @param {} options
	*/
	constructor(options) {
		Object.assign(this, Common.extend({
			delta: 1e3 / 60,
			frameDelta: null,
			frameDeltaSmoothing: true,
			frameDeltaSnapping: true,
			frameDeltaHistory: [],
			frameDeltaHistorySize: 100,
			frameRequestId: null,
			timeBuffer: 0,
			timeLastTick: null,
			maxUpdates: null,
			maxFrameTime: 1e3 / 30,
			lastUpdatesDeferred: 0,
			enabled: true
		}, options));
		this.fps = 0;
	}
	/**
	* Creates a new Runner.
	* See the properties section below for detailed information on what you can pass via the `options` object.
	* @method create
	* @param {} options
	*/
	static create(options) {
		return new Runner(options);
	}
	/**
	* Runs a `Matter.Engine` whilst synchronising engine updates with the browser frame rate.
	* See module and properties descriptions for more information on this runner.
	* Alternatively see `Engine.update` to step the engine directly inside your own game loop implementation.
	* @method run
	* @param {runner} runner
	* @param {engine} [engine]
	* @return {runner} runner
	*/
	static run(runner, engine) {
		runner.timeBuffer = Runner._frameDeltaFallback;
		(function onFrame(time) {
			runner.frameRequestId = Runner._onNextFrame(runner, onFrame);
			if (time && runner.enabled) Runner.tick(runner, engine, time);
		})();
		return runner;
	}
	/**
	* Performs a single runner tick as used inside `Runner.run`.
	* See module and properties descriptions for more information on this runner.
	* Alternatively see `Engine.update` to step the engine directly inside your own game loop implementation.
	* @method tick
	* @param {runner} runner
	* @param {engine} engine
	* @param {number} time
	*/
	static tick(runner, engine, time) {
		const tickStartTime = Common.now();
		const engineDelta = runner.delta;
		let updateCount = 0;
		let frameDelta = time - runner.timeLastTick;
		if (!frameDelta || !runner.timeLastTick || frameDelta > Math.max(Runner._maxFrameDelta, runner.maxFrameTime)) frameDelta = runner.frameDelta || Runner._frameDeltaFallback;
		if (runner.frameDeltaSmoothing) {
			runner.frameDeltaHistory.push(frameDelta);
			runner.frameDeltaHistory = runner.frameDeltaHistory.slice(-runner.frameDeltaHistorySize);
			const deltaHistorySorted = runner.frameDeltaHistory.slice(0).sort((a, b) => a - b);
			const deltaHistoryWindow = deltaHistorySorted.slice(deltaHistorySorted.length * Runner._smoothingLowerBound, deltaHistorySorted.length * Runner._smoothingUpperBound);
			frameDelta = Runner._mean(deltaHistoryWindow) || frameDelta;
		}
		if (runner.frameDeltaSnapping) frameDelta = 1e3 / Math.round(1e3 / frameDelta);
		runner.frameDelta = frameDelta;
		runner.timeLastTick = time;
		runner.timeBuffer += runner.frameDelta;
		runner.timeBuffer = Common.clamp(runner.timeBuffer, 0, runner.frameDelta + engineDelta * Runner._timeBufferMargin);
		runner.lastUpdatesDeferred = 0;
		const maxUpdates = runner.maxUpdates || Math.ceil(runner.maxFrameTime / engineDelta);
		const event = { timestamp: engine.timing.timestamp };
		Events.trigger(runner, "beforeTick", event);
		Events.trigger(runner, "tick", event);
		const updateStartTime = Common.now();
		while (engineDelta > 0 && runner.timeBuffer >= engineDelta * Runner._timeBufferMargin) {
			Events.trigger(runner, "beforeUpdate", event);
			Engine.update(engine, engineDelta);
			Events.trigger(runner, "afterUpdate", event);
			runner.timeBuffer -= engineDelta;
			updateCount += 1;
			const elapsedTimeTotal = Common.now() - tickStartTime;
			const elapsedTimeUpdates = Common.now() - updateStartTime;
			const elapsedNextEstimate = elapsedTimeTotal + Runner._elapsedNextEstimate * elapsedTimeUpdates / updateCount;
			if (updateCount >= maxUpdates || elapsedNextEstimate > runner.maxFrameTime) {
				runner.lastUpdatesDeferred = Math.round(Math.max(0, runner.timeBuffer / engineDelta - Runner._timeBufferMargin));
				break;
			}
		}
		engine.timing.lastUpdatesPerFrame = updateCount;
		Events.trigger(runner, "afterTick", event);
		if (runner.frameDeltaHistory.length >= 100) {
			if (runner.lastUpdatesDeferred && Math.round(runner.frameDelta / engineDelta) > maxUpdates) Common.warnOnce("Matter.Runner: runner reached runner.maxUpdates, see docs.");
			else if (runner.lastUpdatesDeferred) Common.warnOnce("Matter.Runner: runner reached runner.maxFrameTime, see docs.");
			if (typeof runner.isFixed !== "undefined") Common.warnOnce("Matter.Runner: runner.isFixed is now redundant, see docs.");
			if (runner.deltaMin || runner.deltaMax) Common.warnOnce("Matter.Runner: runner.deltaMin and runner.deltaMax were removed, see docs.");
			if (runner.fps !== 0) Common.warnOnce("Matter.Runner: runner.fps was replaced by runner.delta, see docs.");
		}
	}
	/**
	* Ends execution of `Runner.run` on the given `runner` by canceling the frame loop.
	* Alternatively to temporarily pause the runner, see `runner.enabled`.
	* @method stop
	* @param {runner} runner
	*/
	static stop(runner) {
		Runner._cancelNextFrame(runner);
	}
	/**
	* Schedules the `callback` on this `runner` for the next animation frame.
	* @private
	* @method _onNextFrame
	* @param {runner} runner
	* @param {function} callback
	* @return {number} frameRequestId
	*/
	static _onNextFrame(runner, callback) {
		if (typeof window !== "undefined" && window.requestAnimationFrame) runner.frameRequestId = window.requestAnimationFrame(callback);
		else throw new Error("Matter.Runner: missing required global window.requestAnimationFrame.");
		return runner.frameRequestId;
	}
	/**
	* Cancels the last callback scheduled by `Runner._onNextFrame` on this `runner`.
	* @private
	* @method _cancelNextFrame
	* @param {runner} runner
	*/
	static _cancelNextFrame(runner) {
		if (typeof window !== "undefined" && window.cancelAnimationFrame) window.cancelAnimationFrame(runner.frameRequestId);
		else throw new Error("Matter.Runner: missing required global window.cancelAnimationFrame.");
	}
	/**
	* Returns the mean of the given numbers.
	* @method _mean
	* @private
	* @param {Number[]} values
	* @return {Number} the mean of given values.
	*/
	static _mean(values) {
		let result = 0;
		const valuesLength = values.length;
		for (let i = 0; i < valuesLength; i += 1) result += values[i];
		return result / valuesLength || 0;
	}
};

// src/collision/SAT.js
/**
* This module has now been replaced by `Matter.Collision`.
*
* All usage should be migrated to `Matter.Collision`.
* For back-compatibility purposes this module will remain for a short term and then later removed in a future release.
*
* The `Matter.SAT` module contains methods for detecting collisions using the Separating Axis Theorem.
*
* @class SAT
* @deprecated
*/
var deprecated = Common.deprecated;
var SAT = class {
	/**
	* Detect collision between two bodies using the Separating Axis Theorem.
	* @deprecated replaced by Collision.collides
	* @method collides
	* @param {body} bodyA
	* @param {body} bodyB
	* @return {collision} collision
	*/
	static collides(bodyA, bodyB) {
		return Collision.collides(bodyA, bodyB);
	}
};
deprecated(SAT, "collides", "SAT.collides ➤ replaced by Collision.collides");

// src/geometry/Svg.js
/**
* The `Matter.Svg` module contains methods for converting SVG images into an array of vector points.
*
* **Requires external polyfill:** The `SVGPathElement.pathSegList` API has been removed from modern
* browsers. To use this module, you must load the [pathseg polyfill](https://github.com/nicolo-ribaudo/pathseg-polyfill)
* before calling any Svg methods. Install via npm (`npm install pathseg`) and import it at your entry point.
*
* See the included usage [examples](https://github.com/liabru/matter-js/tree/master/examples).
*
* @class Svg
*/
var Svg = class Svg {
	/**
	* Converts an SVG path into an array of vector points.
	* If the input path forms a concave shape, you must decompose the result into convex parts before use.
	* See `Bodies.fromVertices` which provides support for this.
	* Note that this function is not guaranteed to support complex paths (such as those with holes).
	* You must load the `pathseg.js` polyfill on newer browsers.
	* @method pathToVertices
	* @param {SVGPathElement} path
	* @param {Number} [sampleLength=15]
	* @return {Vector[]} points
	*/
	static pathToVertices(path, sampleLength) {
		sampleLength = sampleLength || 15;
		if (typeof window !== "undefined" && !("SVGPathSeg" in window)) Common.warn("Svg.pathToVertices: SVGPathSeg not defined, a polyfill is required.");
		let i;
		let il;
		let total;
		let point;
		let segment;
		let segments;
		let segmentsQueue;
		let lastSegment;
		let lastPoint;
		let segmentIndex;
		let lx;
		let ly;
		let length = 0;
		let x = 0;
		let y = 0;
		const points = [];
		const addPoint = (px, py, pathSegType) => {
			const isRelative = pathSegType % 2 === 1 && pathSegType > 1;
			if (!lastPoint || px != lastPoint.x || py != lastPoint.y) {
				if (lastPoint && isRelative) {
					lx = lastPoint.x;
					ly = lastPoint.y;
				} else {
					lx = 0;
					ly = 0;
				}
				const point = {
					x: lx + px,
					y: ly + py
				};
				if (isRelative || !lastPoint) lastPoint = point;
				points.push(point);
				x = lx + px;
				y = ly + py;
			}
		};
		const addSegmentPoint = (segment) => {
			const segType = segment.pathSegTypeAsLetter.toUpperCase();
			if (segType === "Z") return;
			switch (segType) {
				case "M":
				case "L":
				case "T":
				case "C":
				case "S":
				case "Q":
					x = segment.x;
					y = segment.y;
					break;
				case "H":
					x = segment.x;
					break;
				case "V": y = segment.y;
			}
			addPoint(x, y, segment.pathSegType);
		};
		Svg._svgPathToAbsolute(path);
		total = path.getTotalLength();
		segments = [];
		for (i = 0; i < path.pathSegList.numberOfItems; i += 1) segments.push(path.pathSegList.getItem(i));
		segmentsQueue = segments.concat();
		while (length < total) {
			segmentIndex = path.getPathSegAtLength(length);
			segment = segments[segmentIndex];
			if (segment != lastSegment) {
				while (segmentsQueue.length && segmentsQueue[0] != segment) addSegmentPoint(segmentsQueue.shift());
				lastSegment = segment;
			}
			switch (segment.pathSegTypeAsLetter.toUpperCase()) {
				case "C":
				case "T":
				case "S":
				case "Q":
				case "A":
					point = path.getPointAtLength(length);
					addPoint(point.x, point.y, 0);
			}
			length += sampleLength;
		}
		for (i = 0, il = segmentsQueue.length; i < il; ++i) addSegmentPoint(segmentsQueue[i]);
		return points;
	}
	static _svgPathToAbsolute(path) {
		let x0;
		let y0;
		let x1;
		let y1;
		let x2;
		let y2;
		let x = 0;
		let y = 0;
		const segs = path.pathSegList;
		const len = segs.numberOfItems;
		for (let i = 0; i < len; ++i) {
			const seg = segs.getItem(i);
			const segType = seg.pathSegTypeAsLetter;
			if (/[MLHVCSQTA]/.test(segType)) {
				if ("x" in seg) x = seg.x;
				if ("y" in seg) y = seg.y;
			} else {
				if ("x1" in seg) x1 = x + seg.x1;
				if ("x2" in seg) x2 = x + seg.x2;
				if ("y1" in seg) y1 = y + seg.y1;
				if ("y2" in seg) y2 = y + seg.y2;
				if ("x" in seg) x += seg.x;
				if ("y" in seg) y += seg.y;
				switch (segType) {
					case "m":
						segs.replaceItem(path.createSVGPathSegMovetoAbs(x, y), i);
						break;
					case "l":
						segs.replaceItem(path.createSVGPathSegLinetoAbs(x, y), i);
						break;
					case "h":
						segs.replaceItem(path.createSVGPathSegLinetoHorizontalAbs(x), i);
						break;
					case "v":
						segs.replaceItem(path.createSVGPathSegLinetoVerticalAbs(y), i);
						break;
					case "c":
						segs.replaceItem(path.createSVGPathSegCurvetoCubicAbs(x, y, x1, y1, x2, y2), i);
						break;
					case "s":
						segs.replaceItem(path.createSVGPathSegCurvetoCubicSmoothAbs(x, y, x2, y2), i);
						break;
					case "q":
						segs.replaceItem(path.createSVGPathSegCurvetoQuadraticAbs(x, y, x1, y1), i);
						break;
					case "t":
						segs.replaceItem(path.createSVGPathSegCurvetoQuadraticSmoothAbs(x, y), i);
						break;
					case "a":
						segs.replaceItem(path.createSVGPathSegArcAbs(x, y, seg.r1, seg.r2, seg.angle, seg.largeArcFlag, seg.sweepFlag), i);
						break;
					case "z":
					case "Z":
						x = x0;
						y = y0;
				}
			}
			if (segType == "M" || segType == "m") {
				x0 = x;
				y0 = y;
			}
		}
	}
};

// src/body/World.js
/**
* @deprecated Use `Matter.Composite` instead. This module is a thin re-export alias
* and will be removed in a future release.
*
* All usage should be migrated to the equivalent functions found on `Matter.Composite`.
* For example `World.add(world, body)` now becomes `Composite.add(world, body)`.
*
* The property `world.gravity` has been moved to `engine.gravity`.
*
* @class World
*/
var World = class {
	/** @deprecated Use Composite.create instead. */
	static create = Composite.create;
	/** @deprecated Use Composite.add instead. */
	static add = Composite.add;
	/** @deprecated Use Composite.remove instead. */
	static remove = Composite.remove;
	/** @deprecated Use Composite.clear instead. */
	static clear = Composite.clear;
	/** @deprecated Use Composite.addComposite instead. */
	static addComposite = Composite.addComposite;
	/** @deprecated Use Composite.addBody instead. */
	static addBody = Composite.addBody;
	/** @deprecated Use Composite.addConstraint instead. */
	static addConstraint = Composite.addConstraint;
};

// src/module/main.js
Matter.Axes = Axes;
Matter.Bodies = Bodies;
Matter.Body = Body;
Matter.Bounds = Bounds;
Matter.Collision = Collision;
Matter.Common = Common;
Matter.Composite = Composite;
Matter.Composites = Composites;
Matter.Constraint = Constraint;
Matter.Contact = Contact;
Matter.Detector = Detector;
Matter.Engine = Engine;
Matter.Events = Events;
Matter.Mouse = Mouse;
Matter.MouseConstraint = MouseConstraint;
Matter.Pair = Pair;
Matter.Pairs = Pairs;
Matter.Plugin = Plugin;
Matter.Query = Query;
Matter.Render = Render;
Matter.Resolver = Resolver;
Matter.Runner = Runner;
Matter.SAT = SAT;
Matter.Sleeping = Sleeping;
Matter.Svg = Svg;
Matter.Vector = Vector;
Matter.Vertices = Vertices;
Matter.World = World;
var main_default = Matter;

export { Axes, Bodies, Body, Bounds, Collision, Common, Composite, Composites, Constraint, Contact, Detector, Engine, Events, Mouse, MouseConstraint, Pair, Pairs, Plugin, Query, Render, Resolver, Runner, SAT, Sleeping, Svg, Vector, Vertices, World, main_default as default };
//# sourceMappingURL=matter.js.map