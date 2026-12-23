import { initialUIState } from '../reducer';
import { isNavigationMinimized } from '../selectors';

describe('UI selectors', () => {
  describe('isNavigationMinimized', () => {
    it('should return the correct value (true) stored in state', () => {
      const result = isNavigationMinimized.projector({
        ...initialUIState,
        navigationMinimized: true,
      });
      expect(result).toBe(true);
    });

    it('should return the correct value (false) stored in state', () => {
      const result = isNavigationMinimized.projector({
        ...initialUIState,
      });
      expect(result).toBe(false);
    });
  });
});
