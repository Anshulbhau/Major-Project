import { describe, it, expect } from 'vitest';
import { extractProductIdFromQr } from './qr';

describe('extractProductIdFromQr', () => {
  it('returns id for absolute url', () => {
    expect(extractProductIdFromQr('https://example.com/product/123')).toBe('123');
  });

  it('returns id for path with params', () => {
    expect(extractProductIdFromQr('/product/abc?foo=1')).toBe('abc');
  });

  it('returns null for non product values', () => {
    expect(extractProductIdFromQr('AGRI-123456')).toBeNull();
  });

  it('handles trailing slash', () => {
    expect(extractProductIdFromQr('/product/xyz/')).toBe('xyz');
  });

  it('returns null for empty string', () => {
    expect(extractProductIdFromQr('')).toBeNull();
  });
});
