import { ERROR_MESSAGES, getMessageError } from './error-messages';

describe('getMessageError', () => {
  it('should return message for valid error code', () => {
    expect(getMessageError('ER_001')).toBe(ERROR_MESSAGES['ER_001'].message);
  });

  it('should return empty string for null code', () => {
    expect(getMessageError(null)).toBe('');
  });

  it('should return empty string for undefined code', () => {
    expect(getMessageError(undefined)).toBe('');
  });

  it('should return empty string for unknown error code', () => {
    expect(getMessageError('UNKNOWN_CODE')).toBe('');
  });

  it('should interpolate {{min}} placeholder', () => {
    expect(getMessageError('ER_006', { min: 5 })).toBe(
      'Le champ doit contenir au moins 5 caractères.',
    );
  });

  it('should interpolate {{max}} placeholder', () => {
    expect(getMessageError('ER_007', { max: 50 })).toBe(
      'Le champ ne peut pas dépasser 50 caractères.',
    );
  });

  it('should keep placeholder when parameter is missing', () => {
    expect(getMessageError('ER_007', {})).toContain('{{max}}');
  });

  it('should handle string parameter values', () => {
    const result = getMessageError('ER_006', { min: '10' });
    expect(result).toContain('10');
    expect(result).not.toContain('{{min}}');
  });

  it('should resolve newly added PDL verification codes', () => {
    expect(getMessageError('ER_026')).toBe(ERROR_MESSAGES['ER_026'].message);
    expect(getMessageError('ER_027')).toBe(ERROR_MESSAGES['ER_027'].message);
    expect(getMessageError('ER_028')).toBe(ERROR_MESSAGES['ER_028'].message);
  });

  it('should resolve the alphanumeric with hyphen code', () => {
    expect(getMessageError('ER_038')).toBe(ERROR_MESSAGES['ER_038'].message);
  });
});
