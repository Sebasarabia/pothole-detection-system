import storage from './storage';

const KEY = 'auth_token';

export const loadToken = () => storage.getItem(KEY);
export const saveToken = (token) => storage.setItem(KEY, token);
export const clearToken = () => storage.removeItem(KEY);
