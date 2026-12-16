import test from 'node:test';
import assert from 'node:assert/strict';
import {
  businessDate,
  nextBusinessMidnight,
  operatingDuration,
  operatingClock,
} from '../src/public/businessHistory';

test('business duration uses full calendar years and months with a leap-day anniversary', () => {
  assert.deepEqual(operatingDuration('2012-02-29', '2027-02-28'), [15, 0, 0]);
  assert.deepEqual(operatingDuration('2012-02-29', '2027-03-01'), [15, 0, 1]);
  assert.deepEqual(operatingDuration('2012-02-29', '2028-02-28'), [15, 11, 30]);
  assert.deepEqual(operatingDuration('2012-02-29', '2028-02-29'), [16, 0, 0]);
  assert.deepEqual(operatingDuration('2011-01-31', '2026-03-02'), [15, 1, 2]);
});

test('business duration rejects missing, impossible and future opening dates', () => {
  for (const date of [
    '',
    '2011-2-01',
    '2011-02-29',
    '2011-00-01',
    '2011-13-01',
    '2011-03-00',
    '2027-01-01',
  ]) {
    assert.equal(operatingDuration(date, '2026-12-16'), null);
  }
});

test('business time changes at midnight in Manila regardless of the visitor time zone', () => {
  const before = new Date('2026-12-16T15:59:59.000Z');
  const after = new Date('2026-12-16T16:00:00.000Z');
  assert.equal(businessDate(before), '2026-12-16');
  assert.equal(businessDate(after), '2026-12-17');
  assert.equal(nextBusinessMidnight(before), 1050);
  assert.equal(nextBusinessMidnight(after), 86_400_050);
});

test('the operating clock keeps calendar units and ticks seconds in Manila', () => {
  assert.deepEqual(
    operatingClock('2011-12-16', new Date('2026-12-16T04:23:58Z')),
    [15, 0, 0, 12, 23, 58],
  );
  assert.deepEqual(
    operatingClock('2011-12-16', new Date('2026-12-16T04:23:59Z')),
    [15, 0, 0, 12, 23, 59],
  );
  assert.deepEqual(
    operatingClock('2011-12-16', new Date('2026-12-16T16:00:00Z')),
    [15, 0, 1, 0, 0, 0],
  );
  assert.deepEqual(
    operatingClock('2012-02-29', new Date('2027-02-28T16:01:00Z')),
    [15, 0, 1, 0, 1, 0],
  );
  assert.equal(operatingClock('2027-01-01', new Date('2026-12-16T04:23:59Z')), null);
  assert.equal(operatingClock('2011-12-16', new Date('invalid')), null);
});
