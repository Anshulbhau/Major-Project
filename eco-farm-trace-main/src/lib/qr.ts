export function extractProductIdFromQr(qr: string): string | null {
  if (!qr) return null;
  try {
    const cleaned = qr.trim();
    const marker = '/product/';
    const idx = cleaned.indexOf(marker);
    if (idx !== -1) {
      let tail = cleaned.slice(idx + marker.length);
      tail = tail.split(/[?#]/)[0];
      tail = tail.replace(/\/+$/, ''); // remove trailing slashes
      return tail || null;
    }
    return null;
  } catch (e) {
    return null;
  }
}
