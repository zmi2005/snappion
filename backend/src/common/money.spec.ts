import { shareOf } from './money';

describe('shareOf', () => {
  it('splits a fare across members', () => {
    expect(shareOf(150000, 4)).toBe(37500);
  });

  it('rounds partial rials up', () => {
    expect(shareOf(100, 3)).toBe(34);
  });

  it('does not divide by zero', () => {
    expect(shareOf(150000, 0)).toBe(150000);
  });
});
