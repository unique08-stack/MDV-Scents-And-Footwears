export const ADMIN_EMAIL = 'agbogununique2008@gmail.com';
export const ADMIN_ROUTE = '/mdv-atelier-vault-7k9x';

export function isAdminUser(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(emailVerified && email?.toLowerCase() === ADMIN_EMAIL);
}
