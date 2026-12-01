import { getLocalDateISO } from '../src/utils/date';
import { TCM_ORGAN_CLOCK, getActiveMeridianInfo } from '../src/features/tcmClockData';

describe('Clinical date & TCM circadian clock helpers', () => {
  it('formats local date YYYY-MM-DD without UTC rollover drift', () => {
    const dt = new Date(2026, 11, 1, 0, 15, 0); // Dec 1, 2026 00:15 local time
    expect(getLocalDateISO(dt)).toBe('2026-12-01');
  });

  it('defines 12 continuous 2-hour TCM meridian windows free of raw markdown asterisks', () => {
    expect(TCM_ORGAN_CLOCK).toHaveLength(12);
    for (const w of TCM_ORGAN_CLOCK) {
      expect(w.tcmEnergetics).not.toContain('*');
      expect(w.modernPhysiology.length).toBeGreaterThan(20);
      expect(w.acupoint.length).toBeGreaterThan(4);
    }
  });

  it('resolves Liver meridian during 01:00-02:59 and wraps Gallbladder across midnight', () => {
    const liverInfo = getActiveMeridianInfo(new Date(2026, 11, 1, 2, 10, 0));
    expect(liverInfo.current.id).toBe('liver');
    expect(liverInfo.next.id).toBe('lung');

    const gbLate = getActiveMeridianInfo(new Date(2026, 11, 1, 23, 30, 0));
    expect(gbLate.current.id).toBe('gallbladder');

    const gbEarly = getActiveMeridianInfo(new Date(2026, 11, 1, 0, 30, 0));
    expect(gbEarly.current.id).toBe('gallbladder');
  });
});
