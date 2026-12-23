import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import { ErrorMessagePipe } from './error-message.pipe';

describe('ErrorMessagePipe', () => {
  let pipe: ErrorMessagePipe;

  beforeEach(() => {
    pipe = new ErrorMessagePipe();
  });

  it('should create', () => {
    expect(pipe).toBeTruthy();
  });

  describe('without parameters', () => {
    it('should return message for valid error code', () => {
      const result = pipe.transform('ER_001');
      expect(result).toBe(ERROR_MESSAGES['ER_001'].message);
    });

    it('should return null for null code', () => {
      expect(pipe.transform(null)).toBeNull();
    });

    it('should return null for undefined code', () => {
      expect(pipe.transform(undefined)).toBeNull();
    });

    it('should return null for unknown error code', () => {
      expect(pipe.transform('UNKNOWN_CODE')).toBeNull();
    });
  });

  describe('with interpolation parameters', () => {
    it('should interpolate {{min}} placeholder', () => {
      const result = pipe.transform('ER_006', { min: 5 });
      expect(result).toBe('Le champ doit contenir au moins 5 caractères.');
      expect(result).not.toContain('{{min}}');
    });

    it('should interpolate {{max}} placeholder', () => {
      const result = pipe.transform('ER_007', { max: 50 });
      expect(result).toBe('Le champ ne peut pas dépasser 50 caractères.');
      expect(result).not.toContain('{{max}}');
    });

    it('should keep placeholder when parameter is missing', () => {
      const result = pipe.transform('ER_007', {});
      expect(result).toContain('{{max}}');
    });

    it('should handle string parameter values', () => {
      const result = pipe.transform('ER_006', { min: '10' });
      expect(result).toContain('10');
      expect(result).not.toContain('{{min}}');
    });
  });
});
