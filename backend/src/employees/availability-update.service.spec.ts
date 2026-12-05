import { declaredHours } from './availability-update.service.js';
import { decimalText, projectHoursNumber } from './decimal-hours.js';

describe('declared weekly hours', () => {
  it.each([['0', 0], ['1e-2', 0.01], ['3e-1', 0.3], ['168e0', 168]])('keeps canonical %s exact', (exact, number) => {
    expect(decimalText(declaredHours(exact))).toBe(exact);
    expect(projectHoursNumber(declaredHours(exact))).toBe(number);
  });

  it.each(['-1e0', '169e0', '168001e-3', '1e-3', '10e-2', 'NaN', 'Infinity', '0.5', '1e0\n'])('rejects %s', exact => {
    expect(() => declaredHours(exact)).toThrow();
  });
});
