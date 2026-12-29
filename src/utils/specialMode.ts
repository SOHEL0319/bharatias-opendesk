export type SpecialRole = 'admin' | 'partner' | 'none';

function normalizeEmail(raw: string | null | undefined): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function getSpecialRole(email: string | null | undefined): SpecialRole {
  const candidate = normalizeEmail(email);
  if (!candidate) return 'none';

  const adminEmail = normalizeEmail(import.meta.env.VITE_SPECIAL_ADMIN_EMAIL);
  const partnerEmail = normalizeEmail(import.meta.env.VITE_SPECIAL_PARTNER_EMAIL);

  if (adminEmail && candidate === adminEmail) {
    return 'admin';
  }
  if (partnerEmail && candidate === partnerEmail) {
    return 'partner';
  }
  return 'none';
}
