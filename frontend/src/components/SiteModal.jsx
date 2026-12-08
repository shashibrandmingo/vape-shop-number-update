import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

function makeSlug(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function SiteModal({ site, onClose, onSave }) {
  const isEdit = Boolean(site);
  const [name, setName] = useState(site?.name || '');
  const [slug, setSlug] = useState(site?.slug || '');
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [domain, setDomain] = useState(site?.domain || '');
  const [phone, setPhone] = useState(site?.phone || '');
  const [whatsapp, setWhatsapp] = useState(site?.whatsapp || '');
  const [notes, setNotes] = useState(site?.notes || '');
  const [active, setActive] = useState(site ? site.active : true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slugTouched) {
      setSlug(makeSlug(name));
    }
  }, [name, slugTouched]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        name,
        slug,
        domain,
        phone,
        whatsapp: whatsapp || phone,
        notes,
        active,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Website' : 'Add New Website'}</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>Website Name *</label>
            <input
              type="text"
              placeholder="e.g. Vape Shop Delhi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="field">
            <label>Unique Site ID (Slug) *</label>
            <input
              type="text"
              placeholder="e.g. vape-shop-delhi"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              required
            />
          </div>

          <div className="field">
            <label>Website URL / Domain (optional)</label>
            <input
              type="text"
              placeholder="e.g. https://vapeshopdelhi.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Mobile / Call Number *</label>
            <input
              type="text"
              placeholder="e.g. +91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>WhatsApp Number (blank chhodein agar same hai)</label>
            <input
              type="text"
              placeholder="e.g. +91 98765 43210"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Notes (optional)</label>
            <textarea
              rows={2}
              placeholder="Koi bhi note..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {isEdit && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Website Active (API se number serve hoga)
            </label>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Website'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
