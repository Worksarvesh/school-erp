import { useSession } from '@/state/session';

/** True when the active membership holds the key. UX only: the API enforces every call itself. */
export function usePermission(key: string): boolean {
  return useSession((s) => s.active?.permissions.includes(key) ?? false);
}

/** True when the active membership holds at least one of the keys. */
export function useAnyPermission(keys: readonly string[]): boolean {
  return useSession((s) => keys.some((k) => s.active?.permissions.includes(k) ?? false));
}

/** Non-hook check for code that already has the permission list. */
export const holds = (permissions: readonly string[] | undefined, key: string) =>
  permissions?.includes(key) ?? false;
