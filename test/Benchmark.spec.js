import { expect, test } from 'vitest';
import { captureBenchmark } from './TestTools.js';

const sample = (overlap, overlapCount = 300) => ({ overlap, overlapCount, duration: 1, memory: 1 });

test('overlap reports omit sparse or negligible reference data without claiming a reduction', () => {
    const sparse = [sample(0, 1), sample(0)];
    expect(captureBenchmark(sparse, sparse).overlapChange).toBeNull();
    expect(captureBenchmark([sample(0)], [sample(1)]).overlapChange).toBe(-1);
});

test('the overlap comparison uses the numeric median of relative changes', () => {
    const current = [sample(3), sample(11), sample(0.5)];
    const reference = [sample(1), sample(1), sample(1)];
    expect(captureBenchmark(current, reference).overlapChange).toBe(2);
    expect(captureBenchmark(current.slice(0, 2), reference.slice(0, 2)).overlapChange).toBe(6);
});
