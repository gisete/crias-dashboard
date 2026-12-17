import { inferRegistrationYear } from '../registration-month';

describe('inferRegistrationYear', () => {
  it('keeps the submission year for the same month', () => {
    expect(inferRegistrationYear('julho', '2026-07-27T12:05:02.000Z')).toBe(2026);
  });

  it('keeps the submission year for a later month', () => {
    expect(inferRegistrationYear('setembro', '2026-07-27T12:00:00.000Z')).toBe(2026);
  });

  it('rolls January forward when submitted in December', () => {
    expect(inferRegistrationYear('janeiro', '2026-12-17T10:00:00.000Z')).toBe(2027);
  });

  it('rolls February forward when submitted in November', () => {
    expect(inferRegistrationYear('fevereiro', '2026-11-20T10:00:00.000Z')).toBe(2027);
  });

  it('treats a recent past month as a late registration in the same year', () => {
    expect(inferRegistrationYear('janeiro', '2027-02-02T10:00:00.000Z')).toBe(2027);
    expect(inferRegistrationYear('novembro', '2026-12-17T10:00:00.000Z')).toBe(2026);
  });

  it('treats December submitted in early January as last year', () => {
    expect(inferRegistrationYear('dezembro', '2027-01-03T10:00:00.000Z')).toBe(2026);
  });

  it('uses Lisbon time at the turn of the year', () => {
    // 23:30 UTC on 31 Dec is 23:30 in Lisbon (winter, UTC+0): still December.
    expect(inferRegistrationYear('dezembro', '2026-12-31T23:30:00.000Z')).toBe(2026);
    expect(inferRegistrationYear('janeiro', '2026-12-31T23:30:00.000Z')).toBe(2027);
  });

  it('accepts accent-less and capitalised month names', () => {
    expect(inferRegistrationYear('Janeiro', '2026-12-17T10:00:00.000Z')).toBe(2027);
    expect(inferRegistrationYear(' janeiro ', '2026-12-17T10:00:00.000Z')).toBe(2027);
  });

  it('falls back to the submission year for an unknown month', () => {
    expect(inferRegistrationYear(null, '2026-12-17T10:00:00.000Z')).toBe(2026);
    expect(inferRegistrationYear('xyz', '2026-12-17T10:00:00.000Z')).toBe(2026);
  });
});
