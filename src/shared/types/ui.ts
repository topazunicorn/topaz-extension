/**
 * User interface and popup state types
 * Manages popup views, edit modes, and UI interactions
 */

import type { Profile } from './core.js';

export interface PopupState {
  currentView: 'main' | 'settings' | 'edit';
  isEditMode: boolean;
  editingProfile: string | null;
  activeTab: 'whitelist' | 'blacklist';
  tempProfileData: Partial<Profile>;
}