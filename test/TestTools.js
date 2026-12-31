import fs from 'fs';
import { createRequire } from 'module';
import compactStringify from 'json-stringify-pretty-compact';

const require = createRequire(import.meta.url);

const comparePath = './test/__compare__';
const compareCommand = 'open http://localhost:8000/?compare';
const diffSaveCommand = 'npm run test-save';
const diffCommand = 'code -n -d test/__compare__/examples-build.json test/__compare__/examples-dev.json';
const equalityThreshold = 1;
const colors = { Red: 31, Green: 32, Yellow: 33, White: 37, BrightWhite: 90, BrightCyan: 36 };

const comparisonReport = (capturesDev, capturesBuild, devSize, buildSize, buildVersion, save, benchmark) => {
    const {
        durationChange,
        memoryChange,
        overlapChange,
        overlapSamples
    } = captureBenchmark(capturesDev, capturesBuild);

    const filesizeChange = (devSize / buildSize) - 1;

    const firstCapture = Object.entries(capturesDev)[0][1];
    const updates = firstCapture.extrinsic.updates;

    const similaritys = extrinsicSimilarity(capturesDev, capturesBuild);
    const similarityAverage = extrinsicSimilarityAverage(similaritys);
    const similarityAveragePerUpdate = Math.pow(1, -1 / updates) * Math.pow(similarityAverage, 1 / updates);
    const similarityEntries = Object.entries(similaritys);
    similarityEntries.sort((a, b) => a[1] - b[1]);

    const devIntrinsicsChanged = {};
    const buildIntrinsicsChanged = {};
    let intrinsicChangeCount = 0;

    const captureSummary = Object.entries(capturesDev)
        .map(([name]) => {
            const changedIntrinsics = !deepEqual(capturesDev[name].intrinsic, capturesBuild[name].intrinsic);

            if (changedIntrinsics) {
                capturesDev[name].changedIntrinsics = true;
                if (intrinsicChangeCount < 1) {
                    devIntrinsicsChanged[name] = capturesDev[name].state;
                    buildIntrinsicsChanged[name] = capturesBuild[name].state;
                    intrinsicChangeCount += 1;
                }
            }

            return { name };
        })
        .sort((a, b) => a.name.localeCompare(b.name));

    const report = (breakEvery, format) => [
        [`Output sample comparison estimates of ${similarityEntries.length} examples`,
         `against adjusted upstream ${format('matter-js@' + buildVersion, colors.Yellow)}:`
        ].join(' '),

        `\n\n${format(`Similarity`, colors.White)}  `,
        `${format(formatPercent(similarityAveragePerUpdate, false, true), formatColor(similarityAveragePerUpdate === 1))}% `,

        ` ${format('Median overlap (' + overlapSamples + ' scenes)', colors.White)}`,
        overlapChange === null ? ' n/a' : ` ${format(formatPercent(overlapChange), formatColor(overlapChange <= 0))}%`,

        ` ${format('Filesize', colors.White)}`,
        `${format(formatPercent(filesizeChange), formatColor(filesizeChange <= 0))}%`,
        `${format(`${(devSize / 1024).toPrecision(4)} KB`, colors.White)}`,

        ...(benchmark ? [
            `\n${format('Performance', colors.White)}`,
            ` ${format(formatPercent(durationChange), formatColor(durationChange >= 0))}%`,

            `  ${format('Memory', colors.White)} `,
            ` ${format(formatPercent(memoryChange), formatColor(memoryChange <= 0))}%`,
        ] : []),

        captureSummary.reduce((output, p, i) => {
            output += `${p.name} `;
            output += `${similarityRatings(similaritys[p.name])} `;
            output += `${changeRatings(capturesDev[p.name].changedIntrinsics)} `;
            if (i > 0 && i < captureSummary.length && breakEvery > 0 && i % breakEvery === 0) {
                output += '\n';
            }
            return output;
        }, '\n\n'),

        `\n\nwhere for the sample  · no change detected  ● extrinsics changed  ◆ intrinsics changed\n`,

        similarityAverage < 1 ? `\n${format('▶', colors.White)} ${format(compareCommand + '=' + 150 + '#' + similarityEntries[0][0], colors.BrightCyan)}` : '',
        intrinsicChangeCount > 0 ? `\n${format('▶', colors.White)} ${format((save ? diffCommand : diffSaveCommand), colors.BrightCyan)}` : ''
    ].join('  ');

    if (save) {
        writeResult('examples-dev', devIntrinsicsChanged);
        writeResult('examples-build', buildIntrinsicsChanged);
        writeResult('examples-report', report(5, s => s));
    }

    return report(5, color);
};

const similarityRatings = similarity => similarity < equalityThreshold ? color('●', colors.Yellow) : '·';

const changeRatings = isChanged => isChanged ? color('◆', colors.White) : '·';

const color = (text, number) => number ? `\x1b[${number}m${text}\x1b[0m` : text;

const formatColor = isGreen => isGreen ? colors.Green : colors.Yellow;

const formatPercent = (val, showSign=true, showFractional=false, padStart=6) => {
    let fractionalSign = '';

    if (showFractional && val > 0.9999 && val < 1) {
        val = 0.9999;
        fractionalSign = '>';
    } else if (showFractional && val > 0 && val < 0.0001) {
        val = 0.0001;
        fractionalSign = '<';
    }

    const percentFixed = Math.abs(100 * val).toFixed(2);
    const sign = parseFloat((100 * val).toFixed(2)) >= 0 ? '+' : '-';
    return ((showFractional ? fractionalSign : '') + (showSign ? sign : '') + percentFixed).padStart(padStart, ' ');
};

const noiseThreshold = (val, threshold) => {
    const sign = val < 0 ? -1 : 1;
    const magnitude = Math.abs(val);
    return sign * Math.max(0, magnitude - threshold) / (1 - threshold);
};

const median = values => {
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const smoothExp = (last, current) => {
    const delta = current - last;
    const sign = delta < 0 ? -1 : 1;
    const magnitude = Math.abs(delta);

    if (magnitude < 1) {
        return last + 0.01 * delta;
    }

    return last + Math.sqrt(magnitude) * sign;
};

const deepEqual = (a, b) => {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (typeof a !== typeof b) return false;

    if (typeof a === 'number') {
        return a === b;
    }

    if (typeof a === 'string' || typeof a === 'boolean') {
        return a === b;
    }

    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        return a.every((val, i) => deepEqual(val, b[i]));
    }

    if (typeof a === 'object') {
        const keysA = Object.keys(a).sort();
        const keysB = Object.keys(b).sort();
        if (keysA.length !== keysB.length) return false;
        return keysA.every((key, i) => keysB[i] === key && deepEqual(a[key], b[key]));
    }

    return false;
};

const captureBenchmark = (capturesDev, capturesBuild) => {
    const overlapChanges = [];

    let durationDev = 0;
    let durationBuild = 0;
    let memoryDev = 0;
    let memoryBuild = 0;

    for (const name in capturesDev) {
        durationDev += capturesDev[name].duration;
        durationBuild += capturesBuild[name].duration;

        memoryDev += capturesDev[name].memory;
        memoryBuild += capturesBuild[name].memory;

        const reference = capturesBuild[name], current = capturesDev[name];
        if (reference.overlapCount > 200 && current.overlapCount > 200 && reference.overlap > 0.01) {
            overlapChanges.push((current.overlap - reference.overlap) / reference.overlap);
        }
    }

    const durationChange = 1 - noiseThreshold(durationDev / durationBuild, 0.02);
    const memoryChange = noiseThreshold(memoryDev / memoryBuild, 0.02) - 1;
    const overlapChange = overlapChanges.length ? median(overlapChanges) : null;

    return {
        durationChange,
        memoryChange,
        overlapChange,
        overlapSamples: overlapChanges.length
    };
};

const extrinsicSimilarity = (currentCaptures, referenceCaptures, key='extrinsic') => {
    const result = {};
    const zeroVector = { x: 0, y: 0 };

    for (const name in currentCaptures) {
        const currentExtrinsic = currentCaptures[name][key];
        const referenceExtrinsic = referenceCaptures[name][key];

        let totalCount = 0;
        let totalSimilarity = 0;

        for (const objectType in currentExtrinsic) {
            for (const objectId in currentExtrinsic[objectType]) {
                const currentObject = currentExtrinsic[objectType][objectId];
                const referenceObject = referenceExtrinsic[objectType][objectId];

                for (let i = 0; i < currentObject.vertices.length; i += 1) {
                    const currentPosition = currentObject.position;
                    const currentVertex = currentObject.vertices[i];
                    const referenceVertex = referenceObject.vertices[i] ? referenceObject.vertices[i] : zeroVector;

                    const radius = Math.sqrt(
                        Math.pow(currentVertex.x - currentPosition.x, 2)
                        + Math.pow(currentVertex.y - currentPosition.y, 2)
                    );

                    const distance = Math.sqrt(
                        Math.pow(currentVertex.x - referenceVertex.x, 2)
                        + Math.pow(currentVertex.y - referenceVertex.y, 2)
                    );

                    totalSimilarity += Math.min(1, distance / (2 * radius)) / currentObject.vertices.length;
                }

                totalCount += 1;
            }
        }

        result[name] = 1 - (totalSimilarity / (totalCount || 1));
    }

    return result;
};

const extrinsicSimilarityAverage = (similaritys) => {
    const entries = Object.entries(similaritys);
    let average = 0;

    entries.forEach(([_, similarity]) => average += similarity);

    return average /= entries.length;
};

const serialize = (obj, exclude=()=>false, precision=4, path='$', visited=[], paths=[]) => {
    if (typeof obj === 'number') {
        return parseFloat(obj.toPrecision(precision));
    } else if (typeof obj === 'string' || typeof obj === 'boolean') {
        return obj;
    } else if (obj === null) {
        return 'null';
    } else if (typeof obj === 'undefined') {
        return 'undefined';
    } else if (obj === Infinity) {
        return 'Infinity';
    } else if (obj === -Infinity) {
        return '-Infinity';
    } else if (typeof obj === 'function') {
        return 'function';
    } else if (Array.isArray(obj)) {
        return obj.map(
            (item, index) => serialize(item, exclude, precision, path + '.' + index, visited, paths)
        );
    }

    const visitedIndex = visited.indexOf(obj);

    if (visitedIndex !== -1) {
      return paths[visitedIndex];
    }

    visited.push(obj);
    paths.push(path);

    const result = {};

    for (const key of Object.keys(obj).sort()) {
      if (!exclude(key, obj[key], path + '.' + key)) {
        result[key] = serialize(obj[key], exclude, precision, path + '.' + key, visited, paths);
      }
    }

    return result;
};

const writeResult = (name, obj) => {
    try {
        fs.mkdirSync(comparePath, { recursive: true });
    } catch (err) {
        if (err.code !== 'EEXIST') throw err;
    }

    if (typeof obj === 'string') {
        fs.writeFileSync(`${comparePath}/${name}.md`, obj, 'utf8');
    } else {
        fs.writeFileSync(`${comparePath}/${name}.json`, compactStringify(obj, { maxLength: 100 }), 'utf8');
    }
};

const logReport = (captures, version) => {
    let report = '';

    for (const capture of Object.values(captures)) {
        if (!capture.logs.length) {
            continue;
        }

        report += `  ${capture.name}\n`;

        for (const log of capture.logs) {
            report += `    ${log}\n`;
        }
    }

    return `Output logs from ${color(version, colors.Yellow)} build on last run\n\n`
        + (report ? report : '  None\n');
};

const requireUncached = path => {
    delete require.cache[require.resolve(path)];
    const module = require(path);
    delete require.cache[require.resolve(path)];
    return module;
};

let _importCounter = 0;
const importUncached = async (modulePath) => {
    const resolved = require.resolve(modulePath);
    const url = (await import('url')).pathToFileURL(resolved).href;
    const module = await import(`${url}?v=${++_importCounter}`);
    return module;
};

// options are read from MATTER_TEST_<NAME> env vars, as vitest rejects unknown cli flags
const getArg = (name, defaultValue=null, parser=(v) => v) => {
    const value = process.env[`MATTER_TEST_${name.toUpperCase()}`];
    return typeof value !== 'undefined' ? parser(value) : defaultValue;
};

const toMatchExtrinsics = {
    toMatchExtrinsics(received, value) {
        const similaritys = extrinsicSimilarity(received, value, 'extrinsic');
        const pass = Object.values(similaritys).every(similarity => similarity >= equalityThreshold);

        return {
            message: () => 'Expected positions and velocities to match between builds.',
            pass
        };
    }
};

const toMatchIntrinsics = {
    toMatchIntrinsics(currentCaptures, referenceCaptures) {
        const entries = Object.entries(currentCaptures);
        let changed = false;

        entries.forEach(([name, current]) => {
            const reference = referenceCaptures[name];
            if (!deepEqual(current.intrinsic, reference.intrinsic)) {
                changed = true;
            }
        });

        return {
            message: () => 'Expected intrinsic properties to match between builds.',
            pass: !changed
        };
    }
};

export {
    requireUncached, importUncached, captureBenchmark, comparisonReport, logReport, getArg, smoothExp,
    serialize, toMatchExtrinsics, toMatchIntrinsics
};
