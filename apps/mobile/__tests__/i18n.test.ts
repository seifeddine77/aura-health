import en from '../src/i18n/locales/en.json';
import fr from '../src/i18n/locales/fr.json';
import ar from '../src/i18n/locales/ar.json';

function collectKeys(obj: Record<string, any>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return collectKeys(v, key);
    }
    return [key];
  });
}

describe('i18n locale parity', () => {
  const enKeys = collectKeys(en).sort();
  const frKeys = collectKeys(fr).sort();
  const arKeys = collectKeys(ar).sort();

  it('has identical translation keys across en, fr, and ar', () => {
    expect(frKeys).toEqual(enKeys);
    expect(arKeys).toEqual(enKeys);
  });

  it('contains zero empty translation strings', () => {
    for (const bundle of [en, fr, ar]) {
      for (const key of enKeys) {
        const val = key.split('.').reduce<any>((acc, part) => acc?.[part], bundle);
        expect(typeof val).toBe('string');
        expect(val.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
