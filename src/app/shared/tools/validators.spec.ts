import { FormControl, FormGroup } from '@angular/forms';
import {
  decimalValidator,
  forbiddenSpecialCharsValidator,
  futurePeriodValidator,
  gpsCoordinatesValidator,
  integerValidator,
  IpperValidators,
  maxCurrentYearValidator,
  maxDecimalsValidator,
  nonNegativeNumberValidator,
  numberValidator,
  sirenValidator,
  uniqueBatimentNameValidator,
  yearFormatValidator,
} from './validators';

describe('Validators', () => {
  describe('futurePeriodValidator', () => {
    const buildGroup = (annee: number | null, mois: number | null): FormGroup =>
      new FormGroup({
        annee: new FormControl(annee),
        mois: new FormControl(mois),
      });

    it('should return null when annee or mois is missing', () => {
      expect(futurePeriodValidator()(buildGroup(null, 5))).toBeNull();
      expect(futurePeriodValidator()(buildGroup(2024, null))).toBeNull();
    });

    it('should return null for a past period', () => {
      expect(futurePeriodValidator()(buildGroup(2020, 1))).toBeNull();
    });

    it('should reject the current month', () => {
      const now = new Date();
      const error = futurePeriodValidator()(
        buildGroup(now.getFullYear(), now.getMonth() + 1),
      );
      expect(error?.['futurePeriod']).toBeDefined();
      expect(error?.['futurePeriod'].maxPeriod).toBeTruthy();
    });

    it('should reject a future year', () => {
      const error = futurePeriodValidator()(buildGroup(new Date().getFullYear() + 1, 1));
      expect(error?.['futurePeriod']).toBeDefined();
    });
  });

  describe('sirenValidator', () => {
    it('should return null for valid SIREN with 9 digits', () => {
      const control = new FormControl('123456789');
      expect(sirenValidator(control)).toBeNull();
    });

    it('should return null for valid SIREN with spaces', () => {
      const control = new FormControl('123 456 789');
      expect(sirenValidator(control)).toBeNull();
    });

    it('should return error for invalid SIREN with less than 9 digits', () => {
      const control = new FormControl('12345678');
      expect(sirenValidator(control)).toEqual({ invalidSiren: { value: '12345678' } });
    });

    it('should return error for invalid SIREN with more than 9 digits', () => {
      const control = new FormControl('1234567890');
      expect(sirenValidator(control)).toEqual({ invalidSiren: { value: '1234567890' } });
    });

    it('should return error for SIREN with letters', () => {
      const control = new FormControl('12345678A');
      expect(sirenValidator(control)).toEqual({ invalidSiren: { value: '12345678A' } });
    });
  });

  describe('dateRangeValidator', () => {
    it('should return null when start date is before end date', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeNull();
    });

    it('should return error when start date is after end date', () => {
      const startDate = new Date('2024-12-31');
      const endDate = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(startDate),
        endDate: new FormControl(endDate),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toEqual({
        dateRange: { start: startDate, end: endDate },
      });
    });

    it('should return error when start date equals end date', () => {
      const date = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(date),
        endDate: new FormControl(date),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toEqual({ dateRange: { start: date, end: date } });
    });

    it('should return null when start date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(null),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeNull();
    });

    it('should return null when end date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(null),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeNull();
    });

    it('should return null when both dates are missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(null),
        endDate: new FormControl(null),
      });
      const validator = IpperValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeNull();
    });
  });

  describe('gpsCoordinatesValidator', () => {
    it('should return null for valid GPS coordinates without space', () => {
      const control = new FormControl('48.85661,2.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for valid GPS coordinates with space after comma', () => {
      const control = new FormControl('48.85661, 2.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for valid GPS coordinates with negative longitude', () => {
      const control = new FormControl('41.12345,-5.67890');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return error for longitude out of range (greater than 180)', () => {
      const control = new FormControl('48.85661,181.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidLongitudeRange: { value: 181.35222 },
      });
    });

    it('should return error for longitude out of range (less than -180)', () => {
      const control = new FormControl('48.85661,-181.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidLongitudeRange: { value: -181.35222 },
      });
    });

    it('should return error for latitude out of range (greater than 90)', () => {
      const control = new FormControl('91.85661,2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidLatitudeRange: { value: 91.85661 },
      });
    });

    it('should return error for latitude out of range (less than -90)', () => {
      const control = new FormControl('-91.85661,2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidLatitudeRange: { value: -91.85661 },
      });
    });

    it('should return null for valid GPS coordinates with 2 digits longitude', () => {
      const control = new FormControl('48.85661,10.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for valid GPS coordinates with more than 5 decimals', () => {
      const control = new FormControl('48.856612345,2.352223456');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for empty value', () => {
      const control = new FormControl('');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for latitude with only 1 digit before decimal (valid range)', () => {
      const control = new FormControl('8.85661,2.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return error for latitude with 3 digits before decimal (out of range)', () => {
      const control = new FormControl('148.85661,2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidLatitudeRange: { value: 148.85661 },
      });
    });

    it('should return null for longitude with 3 digits before decimal (valid range)', () => {
      const control = new FormControl('48.85661,123.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for latitude with less than 5 decimals (valid)', () => {
      const control = new FormControl('48.8566,2.35222');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for longitude with less than 5 decimals (valid)', () => {
      const control = new FormControl('48.85661,2.3522');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return null for both coordinates with less than 5 decimals (valid)', () => {
      const control = new FormControl('48.8566,2.3522');
      expect(gpsCoordinatesValidator(control)).toBeNull();
    });

    it('should return error for missing longitude', () => {
      const control = new FormControl('48.85661');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidGpsFormat: { value: '48.85661' },
      });
    });

    it('should return error for missing latitude', () => {
      const control = new FormControl(',2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidGpsFormat: { value: ',2.35222' },
      });
    });

    it('should return error for coordinates without comma separator', () => {
      const control = new FormControl('48.85661 2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidGpsFormat: { value: '48.85661 2.35222' },
      });
    });

    it('should return error for coordinates with semicolon separator', () => {
      const control = new FormControl('48.85661;2.35222');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidGpsFormat: { value: '48.85661;2.35222' },
      });
    });

    it('should return error for non-numeric values', () => {
      const control = new FormControl('ABC.DEF,GHI.JKL');
      expect(gpsCoordinatesValidator(control)).toEqual({
        invalidGpsFormat: { value: 'ABC.DEF,GHI.JKL' },
      });
    });
  });

  describe('dateMaxValidatorFromSiblingControl', () => {
    it('should return null when start date is before end date from sibling', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator(formGroup.controls['startDate'])).toBeNull();
    });

    it('should return error when start date is after end date from sibling', () => {
      const startDate = new Date('2024-12-31');
      const endDate = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(startDate),
        endDate: new FormControl(endDate),
      });
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator(formGroup.controls['startDate'])).toEqual({
        dateRange: { start: startDate, end: endDate },
      });
    });

    it('should return error when start date equals end date from sibling', () => {
      const date = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(date),
        endDate: new FormControl(date),
      });
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator(formGroup.controls['startDate'])).toEqual({
        dateRange: { start: date, end: date },
      });
    });

    it('should return null when start date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(null),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator(formGroup.controls['startDate'])).toBeNull();
    });

    it('should return null when end date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(null),
      });
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator(formGroup.controls['startDate'])).toBeNull();
    });
  });

  describe('dateMinValidatorFromSiblingControl', () => {
    it('should return null when end date is after start date from sibling', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator(formGroup.controls['endDate'])).toBeNull();
    });

    it('should return error when end date is before start date from sibling', () => {
      const startDate = new Date('2024-12-31');
      const endDate = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(startDate),
        endDate: new FormControl(endDate),
      });
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator(formGroup.controls['endDate'])).toEqual({
        dateRange: { start: startDate, end: endDate },
      });
    });

    it('should return error when end date equals start date from sibling', () => {
      const date = new Date('2024-01-01');
      const formGroup = new FormGroup({
        startDate: new FormControl(date),
        endDate: new FormControl(date),
      });
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator(formGroup.controls['endDate'])).toEqual({
        dateRange: { start: date, end: date },
      });
    });

    it('should return null when end date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2024-01-01')),
        endDate: new FormControl(null),
      });
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator(formGroup.controls['endDate'])).toBeNull();
    });

    it('should return null when start date is missing', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(null),
        endDate: new FormControl(new Date('2024-12-31')),
      });
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator(formGroup.controls['endDate'])).toBeNull();
    });
  });

  describe('IpperValidators', () => {
    it('should have hasSirenPattern method', () => {
      expect(IpperValidators.hasSirenPattern).toBeDefined();
      const control = new FormControl('123456789');
      expect(IpperValidators.hasSirenPattern(control)).toBeNull();
    });

    it('should have dateRange method', () => {
      expect(IpperValidators.dateRange).toBeDefined();
      const validator = IpperValidators.dateRange('start', 'end');
      expect(validator).toBeDefined();
    });

    it('should have dateMinFrom method', () => {
      expect(IpperValidators.dateMinFrom).toBeDefined();
      const validator = IpperValidators.dateMinFrom('startDate');
      expect(validator).toBeDefined();
    });

    it('should have dateMaxFrom method', () => {
      expect(IpperValidators.dateMaxFrom).toBeDefined();
      const validator = IpperValidators.dateMaxFrom('endDate');
      expect(validator).toBeDefined();
    });

    it('should have gpsCoordinates method', () => {
      expect(IpperValidators.gpsCoordinates).toBeDefined();
    });

    it('should have maxDecimals method', () => {
      expect(IpperValidators.maxDecimals).toBeDefined();
      const validator = IpperValidators.maxDecimals(2);
      expect(validator).toBeDefined();
    });
  });

  describe('maxDecimalsValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return null for integer (0 decimals)', () => {
      const control = new FormControl(123);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return null for number with 1 decimal when max is 2', () => {
      const control = new FormControl(123.4);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return null for number with exactly max decimals', () => {
      const control = new FormControl(123.45);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return error for number exceeding max decimals', () => {
      const control = new FormControl(123.456);
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toEqual({
        maxDecimals: { max: 2, actual: 3, value: 123.456 },
      });
    });

    it('should return null for string with comma separator within limit', () => {
      const control = new FormControl('123,45');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return error for string with comma separator exceeding limit', () => {
      const control = new FormControl('123,456');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toEqual({
        maxDecimals: { max: 2, actual: 3, value: '123,456' },
      });
    });

    it('should return null for string with dot separator within limit', () => {
      const control = new FormControl('123.45');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should return error for string with dot separator exceeding limit', () => {
      const control = new FormControl('123.456');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toEqual({
        maxDecimals: { max: 2, actual: 3, value: '123.456' },
      });
    });

    it('should return null for non-numeric string (let other validators handle)', () => {
      const control = new FormControl('abc');
      const validator = maxDecimalsValidator(2);
      expect(validator(control)).toBeNull();
    });

    it('should work with maxDecimals(0) for integer validation', () => {
      const validatorZero = maxDecimalsValidator(0);
      expect(validatorZero(new FormControl(123))).toBeNull();
      expect(validatorZero(new FormControl(123.1))).toEqual({
        maxDecimals: { max: 0, actual: 1, value: 123.1 },
      });
    });

    it('should work with maxDecimals(3) for more decimals', () => {
      const validatorThree = maxDecimalsValidator(3);
      expect(validatorThree(new FormControl(123.456))).toBeNull();
      expect(validatorThree(new FormControl(123.4567))).toEqual({
        maxDecimals: { max: 3, actual: 4, value: 123.4567 },
      });
    });
  });

  describe('decimalValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for valid integer', () => {
      const control = new FormControl('123');
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for valid decimal with comma separator', () => {
      const control = new FormControl('123,45');
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for dot separator', () => {
      const control = new FormControl('123.45');
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return decimalFormat error for invalid format', () => {
      const control = new FormControl('abc');
      expect(decimalValidator(control)).toEqual({
        decimalFormat: { value: 'abc' },
      });
    });

    it('should return decimalFormat error for mixed alphanumeric', () => {
      const control = new FormControl('22d,d9');
      expect(decimalValidator(control)).toEqual({
        decimalFormat: { value: '22d,d9' },
      });
    });

    it('should return decimalFormat error for special characters', () => {
      const control = new FormControl('12@34');
      expect(decimalValidator(control)).toEqual({
        decimalFormat: { value: '12@34' },
      });
    });

    it('should return null for single digit', () => {
      const control = new FormControl('5');
      expect(decimalValidator(control)).toBeNull();
    });

    it('should return null for decimal with single decimal digit', () => {
      const control = new FormControl('123,4');
      expect(decimalValidator(control)).toBeNull();
    });
  });

  describe('forbiddenSpecialCharsValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(forbiddenSpecialCharsValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(forbiddenSpecialCharsValidator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      expect(forbiddenSpecialCharsValidator(control)).toBeNull();
    });

    it('should return null for valid text with allowed characters', () => {
      const control = new FormControl('Valid text 123 (test)');
      expect(forbiddenSpecialCharsValidator(control)).toBeNull();
    });

    it('should return null for text with hyphens and underscores', () => {
      const control = new FormControl('test-name_123');
      expect(forbiddenSpecialCharsValidator(control)).toBeNull();
    });

    it('should return error for text with < character', () => {
      const control = new FormControl('test<script>');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test<script>' },
      });
    });

    it('should return error for text with > character', () => {
      const control = new FormControl('test>value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test>value' },
      });
    });

    it('should return error for text with { character', () => {
      const control = new FormControl('test{value}');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test{value}' },
      });
    });

    it('should return error for text with } character', () => {
      const control = new FormControl('test}value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test}value' },
      });
    });

    it('should return error for text with [ character', () => {
      const control = new FormControl('test[value]');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test[value]' },
      });
    });

    it('should return error for text with ] character', () => {
      const control = new FormControl('test]value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test]value' },
      });
    });

    it('should return error for text with ; character', () => {
      const control = new FormControl('test;value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test;value' },
      });
    });

    it('should return error for text with : character', () => {
      const control = new FormControl('test:value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test:value' },
      });
    });

    it('should return error for text with / character', () => {
      const control = new FormControl('test/value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test/value' },
      });
    });

    it('should return error for text with \\ character', () => {
      const control = new FormControl('test\\value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test\\value' },
      });
    });

    it('should return error for text with & character', () => {
      const control = new FormControl('test&value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test&value' },
      });
    });

    it('should return error for text with $ character', () => {
      const control = new FormControl('test$value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test$value' },
      });
    });

    it('should return error for text with | character', () => {
      const control = new FormControl('test|value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test|value' },
      });
    });

    it('should return error for text with = character', () => {
      const control = new FormControl('test=value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test=value' },
      });
    });

    it('should return error for text with * character', () => {
      const control = new FormControl('test*value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test*value' },
      });
    });

    it('should return error for text with ? character', () => {
      const control = new FormControl('test?value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test?value' },
      });
    });

    it('should return error for text with " character', () => {
      const control = new FormControl('test"value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test"value' },
      });
    });

    it('should return error for text with @ character', () => {
      const control = new FormControl('test@value');
      expect(forbiddenSpecialCharsValidator(control)).toEqual({
        forbiddenSpecialChars: { value: 'test@value' },
      });
    });
  });

  describe('integerValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(integerValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(integerValidator(control)).toBeNull();
    });

    it('should return null for valid integer', () => {
      const control = new FormControl(123);
      expect(integerValidator(control)).toBeNull();
    });

    it('should return null for zero', () => {
      const control = new FormControl(0);
      expect(integerValidator(control)).toBeNull();
    });

    it('should return null for negative integer', () => {
      const control = new FormControl(-42);
      expect(integerValidator(control)).toBeNull();
    });

    it('should return null for string integer', () => {
      const control = new FormControl('123');
      expect(integerValidator(control)).toBeNull();
    });

    it('should return error for decimal number', () => {
      const control = new FormControl(123.45);
      expect(integerValidator(control)).toEqual({
        integerRequired: { value: 123.45 },
      });
    });

    it('should return error for string decimal', () => {
      const control = new FormControl('123.45');
      expect(integerValidator(control)).toEqual({
        integerRequired: { value: '123.45' },
      });
    });

    it('should return error for non-numeric string', () => {
      const control = new FormControl('abc');
      expect(integerValidator(control)).toEqual({
        integerRequired: { value: 'abc' },
      });
    });

    it('should return null for large integer', () => {
      const control = new FormControl(999999999);
      expect(integerValidator(control)).toBeNull();
    });
  });

  describe('nonNegativeNumberValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return null for zero', () => {
      const control = new FormControl(0);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return null for positive integer', () => {
      const control = new FormControl(123);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return null for positive decimal', () => {
      const control = new FormControl(123.45);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it("should return null for positive decimal with a ','", () => {
      const control = new FormControl('123,45');
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return null for string positive number', () => {
      const control = new FormControl('123');
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });

    it('should return error for negative integer', () => {
      const control = new FormControl(-5);
      expect(nonNegativeNumberValidator(control)).toEqual({
        positiveNumberRequired: { value: -5 },
      });
    });

    it('should return error for negative decimal', () => {
      const control = new FormControl(-123.45);
      expect(nonNegativeNumberValidator(control)).toEqual({
        positiveNumberRequired: { value: -123.45 },
      });
    });

    it("should return error for negative decimal with a ','", () => {
      const control = new FormControl('-123,45');
      expect(nonNegativeNumberValidator(control)).toEqual({
        positiveNumberRequired: { value: '-123,45' },
      });
    });

    it('should return error for string negative number', () => {
      const control = new FormControl('-42');
      expect(nonNegativeNumberValidator(control)).toEqual({
        positiveNumberRequired: { value: '-42' },
      });
    });

    it('should return null for very small positive number', () => {
      const control = new FormControl(0.001);
      expect(nonNegativeNumberValidator(control)).toBeNull();
    });
  });

  describe('yearFormatValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return null for valid 4-digit year', () => {
      const control = new FormControl('2024');
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return null for year 1900', () => {
      const control = new FormControl('1900');
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return null for numeric year value', () => {
      const control = new FormControl(2024);
      expect(yearFormatValidator(control)).toBeNull();
    });

    it('should return error for 3-digit year', () => {
      const control = new FormControl('999');
      expect(yearFormatValidator(control)).toEqual({
        yearFormat: { value: '999' },
      });
    });

    it('should return error for 5-digit year', () => {
      const control = new FormControl('20241');
      expect(yearFormatValidator(control)).toEqual({
        yearFormat: { value: '20241' },
      });
    });

    it('should return error for year with letters', () => {
      const control = new FormControl('202A');
      expect(yearFormatValidator(control)).toEqual({
        yearFormat: { value: '202A' },
      });
    });

    it('should return error for 2-digit year', () => {
      const control = new FormControl('24');
      expect(yearFormatValidator(control)).toEqual({
        yearFormat: { value: '24' },
      });
    });
  });

  describe('maxCurrentYearValidator', () => {
    const currentYear = new Date().getFullYear();

    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for current year', () => {
      const control = new FormControl(currentYear);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for past year', () => {
      const control = new FormControl(currentYear - 1);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for year 1900', () => {
      const control = new FormControl(1900);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return null for numeric year equal to current year', () => {
      const control = new FormControl(currentYear);
      expect(maxCurrentYearValidator(control)).toBeNull();
    });

    it('should return error for future year', () => {
      const futureYear = currentYear + 1;
      const control = new FormControl(futureYear);
      expect(maxCurrentYearValidator(control)).toEqual({
        maxCurrentYear: { value: futureYear, maxYear: currentYear + 1 },
      });
    });

    it('should return error for year far in the future', () => {
      const futureYear = currentYear + 100;
      const control = new FormControl(futureYear);
      expect(maxCurrentYearValidator(control)).toEqual({
        maxCurrentYear: { value: futureYear, maxYear: currentYear + 1 },
      });
    });
  });

  describe('numberValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for undefined value', () => {
      const control = new FormControl(undefined);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for valid integer', () => {
      const control = new FormControl(123);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for valid decimal', () => {
      const control = new FormControl(12.5);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for string integer', () => {
      const control = new FormControl('123');
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for string decimal', () => {
      const control = new FormControl('12.5');
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for zero', () => {
      const control = new FormControl(0);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for negative number', () => {
      const control = new FormControl(-42);
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for string negative number', () => {
      const control = new FormControl('-42');
      expect(numberValidator(control)).toBeNull();
    });

    it('should return error for alphabetic string', () => {
      const control = new FormControl('abc');
      expect(numberValidator(control)).toEqual({ notANumber: { value: 'abc' } });
    });

    it('should return error for mixed alphanumeric string', () => {
      const control = new FormControl('12abc');
      expect(numberValidator(control)).toEqual({ notANumber: { value: '12abc' } });
    });

    it('should return error for special characters', () => {
      const control = new FormControl('!@#');
      expect(numberValidator(control)).toEqual({ notANumber: { value: '!@#' } });
    });

    it('should return null for string decimal with comma', () => {
      const control = new FormControl('12,34');
      expect(numberValidator(control)).toBeNull();
    });

    it('should return null for string negative decimal with comma', () => {
      const control = new FormControl('-5,67');
      expect(numberValidator(control)).toBeNull();
    });
  });

  describe('uniqueBatimentNameValidator', () => {
    it('should return null for null value', () => {
      const control = new FormControl(null);
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toBeNull();
    });

    it('should return null for empty string', () => {
      const control = new FormControl('');
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toBeNull();
    });

    it('should return null for unique name', () => {
      const control = new FormControl('Bâtiment B');
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toBeNull();
    });

    it('should return error for duplicate name', () => {
      const control = new FormControl('Bâtiment A');
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toEqual({ duplicateBatimentName: true });
    });

    it('should be case-insensitive', () => {
      const control = new FormControl('bâtiment a');
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toEqual({ duplicateBatimentName: true });
    });

    it('should trim whitespace before comparing', () => {
      const control = new FormControl('  Bâtiment A  ');
      const validator = uniqueBatimentNameValidator(['Bâtiment A']);
      expect(validator(control)).toEqual({ duplicateBatimentName: true });
    });

    it('should accept a function as names parameter', () => {
      const control = new FormControl('Bâtiment A');
      const validator = uniqueBatimentNameValidator(() => ['Bâtiment A']);
      expect(validator(control)).toEqual({ duplicateBatimentName: true });
    });

    it('should return null when names list is empty', () => {
      const control = new FormControl('Bâtiment A');
      const validator = uniqueBatimentNameValidator([]);
      expect(validator(control)).toBeNull();
    });
  });

  describe('IpperValidators static methods', () => {
    it('should have noForbiddenSpecialChars method', () => {
      expect(IpperValidators.noForbiddenSpecialChars).toBeDefined();
      const control = new FormControl('valid text');
      expect(IpperValidators.noForbiddenSpecialChars(control)).toBeNull();
    });

    it('should have integer method', () => {
      expect(IpperValidators.integer).toBeDefined();
      const control = new FormControl(123);
      expect(IpperValidators.integer(control)).toBeNull();
    });

    it('should have positiveNumber method', () => {
      expect(IpperValidators.positiveNumber).toBeDefined();
      const control = new FormControl(123);
      expect(IpperValidators.positiveNumber(control)).toBeNull();
    });

    it('should have yearFormatValidator method', () => {
      expect(IpperValidators.yearFormat).toBeDefined();
      const control = new FormControl('2024');
      expect(IpperValidators.yearFormat(control)).toBeNull();
    });

    it('should have yearValidator method', () => {
      expect(IpperValidators.maxCurrentYear).toBeDefined();
      const currentYear = new Date().getFullYear();
      const control = new FormControl(currentYear);
      expect(IpperValidators.maxCurrentYear(control)).toBeNull();
    });

    it('should have decimal method', () => {
      expect(IpperValidators.decimal).toBeDefined();
      const control = new FormControl('123,45');
      expect(IpperValidators.decimal(control)).toBeNull();
    });

    it('should have number method', () => {
      expect(IpperValidators.number).toBeDefined();
      const control = new FormControl(123);
      expect(IpperValidators.number(control)).toBeNull();
    });

    it('should have uniqueBatimentName method', () => {
      expect(IpperValidators.uniqueBatimentName).toBeDefined();
      const validator = IpperValidators.uniqueBatimentName([]);
      expect(validator).toBeDefined();
    });

    it('should have futurePeriod method', () => {
      expect(IpperValidators.futurePeriod).toBeDefined();
      expect(IpperValidators.futurePeriod()).toBeDefined();
    });
  });
});
