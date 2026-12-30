import type { ThemePreference } from '@kanban/shared';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  themePreference: ThemePreference;
}
