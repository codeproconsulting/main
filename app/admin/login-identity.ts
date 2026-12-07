// Username-only staff accounts use a non-deliverable reserved domain.
export function loginIdentity(value: string, usernamesEnabled: boolean) {
  const identity = value.trim();
  if (!usernamesEnabled || identity.includes('@')) return identity;
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/i.test(identity)) throw new Error('Invalid login');
  return `pc.${identity.toLowerCase()}@username.invalid`;
}
