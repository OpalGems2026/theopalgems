import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SpinViewer from './SpinViewer';
import { formatPrice } from '../lib/formatPrice';
import { zoomSrcFor } from '../data/kiraGallery';
import { variantLabel } from '../data/groupStuds';

export const WHATSAPP_NUMBER = '+15612519560';

export function buildWhatsAppLink(productDescription) {
  const msg = encodeURIComponent(
    `Hi! I'm interested in the ${productDescription} I saw on your website. Can you tell me more about it?`
  );
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;
}

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z';

export function WhatsAppIcon({ size = 16, style }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} style={style}>
      <path d={WA_PATH} />
    </svg>
  );
}

const FALLBACK_IMG = '/assets/placeholder-dark.jpg';

/**
 * Shared product card used by category and location grids. Click opens the
 * modal (which shows the photo first, with a 360° option when available).
 */
/** Photos for a product: Kira's multi-angle gallery when present, else its single image. */
export function productPhotos(product) {
  if (!product) return [];
  if (Array.isArray(product.gallery) && product.gallery.length) return product.gallery;
  const one = product.image || product.link;
  return one ? [one] : [];
}

export function ProductCard({ product, onSelect }) {
  const photos = productPhotos(product);
  const hasGallery = Array.isArray(product.gallery) && product.gallery.length > 0;
  const hover = hasGallery && photos.length > 1 ? photos[1] : null;
  return (
    <div
      className={`card inventory-card${hasGallery ? ' inventory-card--studio' : ''}`}
      style={{ cursor: 'pointer' }}
      onClick={() => onSelect(product)}
    >
      <div className={`card__media${hover ? ' card__media--swap' : ''}`}>
        <img
          src={photos[0] || FALLBACK_IMG}
          alt={product.description || product.name}
          loading="lazy"
          onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
        />
        {hover && (
          // Second angle, revealed on hover (desktop). Decorative: same piece.
          <img className="card__media-alt" src={hover} alt="" aria-hidden="true" loading="lazy" />
        )}
        {product.spin && <span className="card__spin-badge">360°</span>}
      </div>
      <div className="card__content" style={{ minHeight: '150px', display: 'flex', flexDirection: 'column', padding: '12px' }}>
        <div style={{ height: '40px', overflow: 'hidden', marginBottom: '4px' }}>
          <h3 style={{ margin: 0, lineHeight: '1.3', fontSize: '13px' }}>{product.description || product.name}</h3>
        </div>
        {formatPrice(product.price) && (
          <p className="inventory-card__price">
            {product.priceMax && product.priceMax !== product.price
              ? `${formatPrice(product.price)} – ${formatPrice(product.priceMax)}`
              : formatPrice(product.price)}
          </p>
        )}
        {Array.isArray(product.variants) && (
          <p className="inventory-card__sizes">{product.variants.length} sizes available</p>
        )}
        <div style={{ marginTop: 'auto' }} onClick={(e) => e.stopPropagation()}>
          <Link to="/book" className="pill primary small">Book to View</Link>
          <a
            href={buildWhatsAppLink(product.description || product.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="pill whatsapp small"
          >
            <WhatsAppIcon size={14} style={{ marginRight: '4px' }} />
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

export function ProductModal({ product: base, onClose }) {
  // Grouped products (the round studs) carry `variants`: one per size. The
  // chosen size supplies photos, price and specs; the name stays the group's.
  const [variantIdx, setVariantIdx] = useState(0);
  const variants = Array.isArray(base?.variants) ? base.variants : null;
  const product = variants
    ? { ...base, ...variants[Math.min(variantIdx, variants.length - 1)], description: base.description, variants }
    : base;
  const [zoomed, setZoomed] = useState(false);
  const [view, setView] = useState('photo'); // 'photo' | 'spin'
  const [shot, setShot] = useState(0);       // which gallery photo is showing
  const [touchX, setTouchX] = useState(null);

  const photos = productPhotos(product);
  const count = photos.length;
  const go = (delta) => { setZoomed(false); setShot((i) => (i + delta + count) % count); };
  // Kira photos have an 1800px copy for zooming. Warm it up as soon as a photo is
  // shown, so clicking to zoom swaps straight to the sharp version.
  const zoomSrc = zoomSrcFor(photos[shot]);
  useEffect(() => {
    if (!zoomSrc) return;
    const pre = new Image();
    pre.src = zoomSrc;
  }, [zoomSrc]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (count > 1 && e.key === 'ArrowRight') go(1);
      if (count > 1 && e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, count]);

  // A new product opens on its first (smallest) size.
  useEffect(() => { setVariantIdx(0); }, [base]);
  // Always open on the first photo, unzoomed, for each product and each size.
  useEffect(() => { setView('photo'); setZoomed(false); setShot(0); }, [base, variantIdx]);

  if (!product) return null;

  const sizeText = variants ? ` (${product.ctw != null ? Number(product.ctw).toFixed(2) + ' ct' : 'ref ' + product.sku}, ref ${product.sku})` : '';
  const waLink = buildWhatsAppLink((product.description || product.name) + sizeText);
  const showSpin = product.spin && view === 'spin';

  const onZoomMove = (e) => {
    if (!zoomed) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    e.currentTarget.style.transformOrigin = `${x}% ${y}%`;
  };

  return (
    <div className="modal" aria-hidden="false" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__dialog product-modal">
        <button className="close" onClick={onClose} aria-label="Close">×</button>
        <div className="product-modal__layout">
          <div className="product-modal__media">
            <div
              className={`product-modal__image${product.gallery ? ' product-modal__image--studio' : ''}`}
              onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX == null || zoomed || count < 2) return;
                const dx = e.changedTouches[0].clientX - touchX;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                setTouchX(null);
              }}
            >
              {showSpin ? (
                <SpinViewer
                  src={product.spin}
                  poster={photos[0]}
                  alt={product.description || product.name}
                />
              ) : (
                <img
                  key={photos[shot]}
                  src={(zoomed && zoomSrc) || photos[shot] || FALLBACK_IMG}
                  alt={`${product.description || product.name}${count > 1 ? ` — view ${shot + 1} of ${count}` : ''}`}
                  className={`product-modal__zoomimg${zoomed ? ' is-zoomed' : ''}`}
                  style={{ cursor: zoomed ? 'zoom-out' : 'zoom-in' }}
                  onClick={() => setZoomed((z) => !z)}
                  onPointerMove={onZoomMove}
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                />
              )}
              {!showSpin && count > 1 && (
                <>
                  <button type="button" className="product-modal__nav product-modal__nav--prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
                  <button type="button" className="product-modal__nav product-modal__nav--next" onClick={() => go(1)} aria-label="Next photo">›</button>
                </>
              )}
              {!showSpin && (
                <span className="product-modal__zoomhint" aria-hidden="true">
                  {zoomed ? 'Click to zoom out' : '⚲ Click to zoom'}
                </span>
              )}
            </div>

            {!showSpin && count > 1 && (
              <div className="product-modal__thumbs" role="tablist" aria-label="Photos">
                {photos.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    role="tab"
                    aria-selected={i === shot}
                    aria-label={`View ${i + 1} of ${count}`}
                    className={`product-modal__thumb${i === shot ? ' is-active' : ''}`}
                    onClick={() => { setZoomed(false); setShot(i); }}
                  >
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}

            {product.spin && (
              <div className="product-modal__viewtoggle" role="group" aria-label="View">
                <button
                  type="button"
                  className={view === 'photo' ? 'is-active' : ''}
                  onClick={() => { setZoomed(false); setView('photo'); }}
                >
                  Photo
                </button>
                <button
                  type="button"
                  className={view === 'spin' ? 'is-active' : ''}
                  onClick={() => { setZoomed(false); setView('spin'); }}
                >
                  360° View
                </button>
              </div>
            )}
          </div>

          <div className="product-modal__info">
            <p className="eyebrow">Our Collection</p>
            <h2>{product.description || product.name}</h2>
            {variants && (
              <div className="product-modal__variant">
                <label htmlFor="variant-select" className="product-modal__spec-label">Size &amp; quality</label>
                <select
                  id="variant-select"
                  value={variantIdx}
                  onChange={(e) => setVariantIdx(Number(e.target.value))}
                >
                  {variants.map((v, i) => (
                    <option key={v.sku} value={i}>{variantLabel(v, formatPrice)}</option>
                  ))}
                </select>
              </div>
            )}
            {formatPrice(product.price) && (
              <>
                <p className="product-modal__price">{formatPrice(product.price)}</p>
                <p className="product-modal__price-note">Reference price · final pricing confirmed in boutique.</p>
              </>
            )}
            {(product.ctw || product.gold || product.diamond || product.cert) && (
            <div className="product-modal__specs">
              {product.ctw && (
                <div className="product-modal__spec">
                  <span className="product-modal__spec-label">Total Carat Weight</span>
                  <span className="product-modal__spec-value">{variants ? Number(product.ctw).toFixed(2) : product.ctw} CTW</span>
                </div>
              )}
              {product.gold && (
                <div className="product-modal__spec">
                  <span className="product-modal__spec-label">Metal</span>
                  <span className="product-modal__spec-value">{product.gold}</span>
                </div>
              )}
              {product.diamond && (
                <div className="product-modal__spec">
                  <span className="product-modal__spec-label">Diamond</span>
                  <span className="product-modal__spec-value">{product.diamond}</span>
                </div>
              )}
              {product.cert && (
                <div className="product-modal__spec">
                  <span className="product-modal__spec-label">Certification</span>
                  <span className="product-modal__spec-value">{product.cert}</span>
                </div>
              )}
            </div>
            )}
            <p className="product-modal__note">All pieces are available to view in person at our boutiques. Book a private appointment or message us on WhatsApp for immediate assistance.</p>
            <div className="product-modal__actions">
              <Link to="/book" className="pill primary">Book Appointment to View</Link>
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="pill whatsapp">
                <WhatsAppIcon size={16} style={{ marginRight: '6px' }} />
                Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
