// Round diamond studs: ten in-store pieces that are the same classic 4-prong
// design in different sizes (checked photo by photo, 2026-12-08). Instead of
// ten near-identical cards they show as ONE card with a size dropdown.
//
// Kira's "Classic Studs" (KJ00136E3) is a 3-prong martini setting — a
// different design — so it is deliberately NOT in this list.
//
// Carat, grade and metal come from the inventory app / boutique sheets, which
// are more precise than the old catalogue entries (e.g. 5055934 is 2.04 ct,
// not 2.4; 503280 is 4.14 ct, not 4). Fields left out are simply unknown.
export const ROUND_STUD_SPECS = {
  '446457':  { ctw: 1.0,  diamond: 'F VS1', gold: '14K White Gold' },
  '227382':  { ctw: 1.0 },
  '5055931': { ctw: 1.62 },
  '493056':  { ctw: 2.0,  gold: '14K White Gold' },
  '5055934': { ctw: 2.04 },
  '114299':  { ctw: 2.9 },
  '503284':  { ctw: 3.16 },
  '503280':  { ctw: 4.14, diamond: 'E VS1', gold: '14K White Gold' },
  '1004':    { ctw: 5.4 },
  '114278':  {},
  // Opal Sol-only stock, same design (added after the photo check, 2026-12-08).
  '315169':  { ctw: 2.0,  gold: '14K White Gold' },
  '265440':  { ctw: 5.0,  gold: '14K White Gold' },
};

export const ROUND_STUDS_NAME = 'round-diamond-studs';

/** "2.04 ct · E VS1 · Certified — $2,880" style label for one size. */
export function variantLabel(v, formatPrice) {
  const parts = [v.ctw != null ? `${Number(v.ctw).toFixed(2)} ct` : 'Carat on request'];
  if (v.diamond) parts.push(v.diamond);
  if (v.cert) parts.push('Certified');
  return `${parts.join(' · ')} — ${formatPrice(v.price)}`;
}

/**
 * Replace the round studs in `list` with one grouped product holding each
 * size as a variant. Works on any catalogue (the shared one or a single
 * boutique's), merging only the sizes that list actually contains; with fewer
 * than two present the list comes back unchanged. The grouped card sits where
 * the first stud was, so the page order barely moves.
 */
export function groupRoundStuds(list) {
  const studs = list.filter((p) => ROUND_STUD_SPECS[p.name]);
  if (studs.length < 2) return list;

  const variants = studs
    .map((p) => {
      const spec = ROUND_STUD_SPECS[p.name];
      return {
        ...p,
        sku: p.name,
        ctw: spec.ctw ?? (p.ctw ? Number(p.ctw) : null),
        diamond: spec.diamond ?? p.diamond ?? null,
        gold: spec.gold ?? p.gold ?? null,
        cert: p.cert || null,
        price: Number(p.price),
      };
    })
    // Smallest first; unknown carat last; same carat -> cheaper first.
    .sort((a, b) => (a.ctw ?? 99) - (b.ctw ?? 99) || a.price - b.price);

  const prices = variants.map((v) => v.price).filter((n) => Number.isFinite(n) && n > 0);
  const first = variants[0];
  const grouped = {
    name: ROUND_STUDS_NAME,
    description: 'Round Diamond Studs',
    category: 'earrings',
    price: Math.min(...prices),
    priceMax: Math.max(...prices),
    variants,
    // Card face uses the smallest size's photo.
    link: first.link,
    image: first.image,
    gallery: first.gallery,
  };

  const out = [];
  let placed = false;
  for (const p of list) {
    if (ROUND_STUD_SPECS[p.name]) {
      if (!placed) { out.push(grouped); placed = true; }
      continue;
    }
    out.push(p);
  }
  return out;
}
