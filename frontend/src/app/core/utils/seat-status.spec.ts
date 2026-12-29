import { seatStatus } from './seat-status';

describe('seatStatus', () => {
  for (const count of [0, 79, 80, 99, 100, 107]) {
    it(`classifies ${count} of 100`, () => {
      expect(seatStatus(count, 100)).toEqual({
        percent: Math.min(count, 100),
        level: count < 80 ? 'open' : count < 100 ? 'almost' : 'full',
        label: count < 80 ? '' : count < 100 ? 'Almost full' : 'Full',
      });
    });
  }
  it('avoids premature tags and handles missing capacity', () => {
    expect(seatStatus(799, 1000).level).toBe('open');
    expect(seatStatus(999, 1000).level).toBe('almost');
    for (const capacity of [0, null, undefined]) {
      expect(seatStatus(1, capacity)).toEqual({ percent: 0, level: 'open', label: '' });
    }
  });
});
