// services/positionService.ts
import { Position, PersistentState } from '../types';

const STORAGE_KEY = 'tbank-bot-persistent-state';

/**
 * Loads the active position from localStorage.
 * @returns {Position | null} The parsed position or null if not found or invalid.
 */
export const loadPosition = (): Position | null => {
  try {
    const storedState = localStorage.getItem(STORAGE_KEY);
    if (storedState) {
      const parsed: PersistentState = JSON.parse(storedState);
      // Basic validation
      if (parsed && typeof parsed.position?.quantity === 'number') {
        return parsed.position;
      }
    }
  } catch (error) {
    console.error('Failed to load or parse position from localStorage:', error);
  }
  return null;
};

/**
 * Saves the active position to localStorage.
 * @param {Position} position The position object to save.
 */
export const savePosition = (position: Position): void => {
  try {
    const state: PersistentState = { position };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save position to localStorage:', error);
  }
};

/**
 * Clears the active position from localStorage.
 */
export const clearPosition = (): void => {
  try {
    const state: PersistentState = { position: null };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Failed to clear position from localStorage:', error);
  }
};