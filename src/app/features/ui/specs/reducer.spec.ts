import { uiActions } from '../actions';
import { initialUIState, uiReducer } from '../reducer';

describe('uiReducer', () => {
  describe('uiActions.toggleNavigation', () => {
    it('should return true if "navigationMinimized" is false', () => {
      const action = uiActions.toggleNavigation();
      const state = uiReducer(initialUIState, action);
      expect(state.navigationMinimized).toBe(true);
    });

    it('should return false if "navigationMinimized" is true', () => {
      const action = uiActions.toggleNavigation();
      const state = uiReducer({ ...initialUIState, navigationMinimized: true }, action);
      expect(state.navigationMinimized).toBe(false);
    });
  });
});
