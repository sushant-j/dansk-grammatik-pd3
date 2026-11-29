import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-speech', () => ({ getAvailableVoicesAsync: async () => [], speak: () => {}, stop: async () => {} }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const { isNatural, pickDanishVoice, rankDanishVoices } = await import('./danishVoice');

const sara = { id: 'sara', name: 'Sara', language: 'da-DK' };
const christel = { id: 'christel', name: 'Microsoft Christel Online (Natural) - Danish (Denmark)', language: 'da-DK' };
const enhanced = { id: 'magnus', name: 'Magnus (Enhanced)', language: 'da-DK' };
const english = { id: 'aria', name: 'Microsoft Aria Online (Natural) - English', language: 'en-US' };

describe('Danish voice choice', () => {
  it('ranks neural over enhanced over basic, and ignores other languages', () => {
    expect(rankDanishVoices([sara, english, enhanced, christel]).map((v) => v.id)).toEqual(['christel', 'magnus', 'sara']);
  });

  it('uses the learner’s pick when this device has it', () => {
    expect(pickDanishVoice([sara, christel], 'sara')?.id).toBe('sara');
  });

  it('falls back to the best voice when the pick is missing on this device', () => {
    expect(pickDanishVoice([sara, christel], 'gone')?.id).toBe('christel');
  });

  it('returns nothing when there is no Danish voice, so the browser picks by language', () => {
    expect(pickDanishVoice([english], null)).toBeUndefined();
  });

  it('accepts underscore language tags and flags natural voices', () => {
    expect(rankDanishVoices([{ id: 'x', name: 'Danish', language: 'da_DK' }])).toHaveLength(1);
    expect(isNatural(christel)).toBe(true);
    expect(isNatural(sara)).toBe(false);
  });
});
