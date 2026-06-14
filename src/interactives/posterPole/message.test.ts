import { describe, it, expect } from 'vitest';
import { clampMessage, isPostable, MESSAGE_LIMIT } from './message';

describe('clampMessage', () => {
  it('truncates to the limit', () => {
    const long = 'x'.repeat(MESSAGE_LIMIT + 20);
    expect(clampMessage(long).length).toBe(MESSAGE_LIMIT);
  });

  it('leaves short text unchanged', () => {
    expect(clampMessage('look!')).toBe('look!');
  });

  it('respects a custom limit', () => {
    expect(clampMessage('hello world', 5)).toBe('hello');
  });
});

describe('isPostable', () => {
  it('is false for empty or whitespace-only text', () => {
    expect(isPostable('')).toBe(false);
    expect(isPostable('   ')).toBe(false);
  });

  it('is true for real text', () => {
    expect(isPostable('hi')).toBe(true);
  });
});
