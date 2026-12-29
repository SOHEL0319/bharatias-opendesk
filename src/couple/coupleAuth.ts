export type CoupleRole = 'admin' | 'partner' | 'unauthorized' | 'none';

function normalizeEmail(raw: string | null | undefined): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function isCouplePortalPath(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.toLowerCase();
  return (
    pathname === '/couple' ||
    pathname.startsWith('/couple/') ||
    pathname === '/couple.html'
  );
}

export function getCoupleRole(email: string | null | undefined): CoupleRole {
  const candidate = normalizeEmail(email);
  if (!candidate) return 'none';

  const adminEmail = normalizeEmail(import.meta.env.VITE_COUPLE_ADMIN_EMAIL);
  const partnerEmail = normalizeEmail(import.meta.env.VITE_COUPLE_PARTNER_EMAIL);

  if (adminEmail && candidate === adminEmail) {
    return 'admin';
  }
  if (partnerEmail && candidate === partnerEmail) {
    return 'partner';
  }
  return 'unauthorized';
}

export function isAuthorizedCoupleEmail(email: string | null | undefined): boolean {
  const role = getCoupleRole(email);
  return role === 'admin' || role === 'partner';
}
