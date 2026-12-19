export const API_BASE_URL = 'http://localhost:8080/api/v1';

export function apiUrl(path: string): string {
  return API_BASE_URL + path;
}

export const TOKEN_KEY = 'family-tree-app-token';
export const USER_KEY = 'family-tree-app-user';
