import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { API_BASE } from '../api';

export default function EmbedModal({ site, onClose }) {
  const [copiedKey, setCopiedKey] = useState('');
  const origin = API_BASE || window.location.origin;

  const scriptTag = `<script src="${origin}/embed.js" data-site="${site.slug}" defer></script>`;
  const htmlExamples = `<!-- Visible mobile number -->
<span data-phone>Loading...</span>

<!-- Click-to-call button -->
<a href="tel:" data-phone-link data-phone-text>Call Now</a>

<!-- WhatsApp button -->
<a href="#" data-whatsapp-link data-whatsapp-text="Hi, I want to order" target="_blank">WhatsApp Us</a>`;
  const apiUrl = `${origin}/api/public/sites/${site.slug}`;

  function copyText(key, text) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Connect "{site.name}"</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Apni frontend website ke HTML me bas ek baar neeche diya script lagayein. Uske baad jab bhi aap yahan number badlenge, live site par number automatic change ho jayega.
        </p>

        <div className="section-label">1. Paste this before &lt;/body&gt; in your website</div>
        <div className="code-block">{scriptTag}</div>
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => copyText('script', scriptTag)}
          >
            {copiedKey === 'script' ? <Check size={14} /> : <Copy size={14} />}
            {copiedKey === 'script' ? 'Copied!' : 'Copy Script Tag'}
          </button>
        </div>

        <div className="section-label">2. Use these attributes where number should appear</div>
        <div className="code-block">{htmlExamples}</div>
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => copyText('html', htmlExamples)}
          >
            {copiedKey === 'html' ? <Check size={14} /> : <Copy size={14} />}
            {copiedKey === 'html' ? 'Copied!' : 'Copy HTML Examples'}
          </button>
        </div>

        <div className="section-label">3. Direct JSON API (for React / custom JS)</div>
        <div className="code-block">{apiUrl}</div>
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => copyText('api', apiUrl)}
          >
            {copiedKey === 'api' ? <Check size={14} /> : <Copy size={14} />}
            {copiedKey === 'api' ? 'Copied!' : 'Copy API URL'}
          </button>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
