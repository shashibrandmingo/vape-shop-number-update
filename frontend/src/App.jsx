import { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  ExternalLink,
  Globe,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { api, clearToken, getToken } from './api';
import LoginScreen from './components/LoginScreen';
import SiteModal from './components/SiteModal';
import EmbedModal from './components/EmbedModal';

function SiteCard({ site, onQuickSave, onEdit, onDelete, onShowEmbed }) {
  const [phone, setPhone] = useState(site.phone || '');
  const [whatsapp, setWhatsapp] = useState(site.whatsapp || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPhone(site.phone || '');
    setWhatsapp(site.whatsapp || '');
  }, [site.phone, site.whatsapp]);

  const isDirty =
    phone.trim() !== (site.phone || '').trim() ||
    whatsapp.trim() !== (site.whatsapp || '').trim();

  async function handleQuickSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onQuickSave(site.id, {
        phone: phone.trim(),
        whatsapp: (whatsapp || phone).trim(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="site-card">
      <div className="site-card-top">
        <div className="site-meta">
          <h3>
            <span>{site.name}</span>
            <span className={`badge ${site.active ? 'badge-active' : 'badge-inactive'}`}>
              {site.active ? 'Active' : 'Inactive'}
            </span>
          </h3>
          <div className="site-sub">
            <span>
              ID: <code>{site.slug}</code>
            </span>
            {site.domain && (
              <a
                href={site.domain.startsWith('http') ? site.domain : `https://${site.domain}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  color: '#93c5fd',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {site.domain}
                <ExternalLink size={12} />
              </a>
            )}
            <span>
              Updated: {new Date(site.updatedAt).toLocaleString()}
            </span>
          </div>
          {site.notes && (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 6 }}>
              {site.notes}
            </p>
          )}
        </div>

        <div className="site-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onShowEmbed(site)}
          >
            <Code2 size={14} />
            Get Script
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEdit(site)}
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(site)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <form className="number-row" onSubmit={handleQuickSave}>
        <div className="field">
          <label>Mobile / Call Number</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            required
          />
        </div>

        <div className="field">
          <label>WhatsApp Number</label>
          <input
            type="text"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+91 98765 43210"
          />
        </div>

        <button
          type="submit"
          className={`btn ${isDirty ? 'btn-success' : 'btn-secondary'}`}
          disabled={!isDirty || saving}
        >
          <Save size={15} />
          {saving ? 'Saving...' : isDirty ? 'Save Number' : 'Saved'}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [authState, setAuthState] = useState('checking'); // checking | unauth | auth
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [modalSite, setModalSite] = useState(null); // undefined=closed, null=new, obj=edit
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [embedSite, setEmbedSite] = useState(null);
  const [toast, setToast] = useState(null);

  function notify(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3000);
  }

  async function loadSites() {
    setLoading(true);
    try {
      const data = await api.getSites();
      setSites(data.sites || []);
    } catch (err) {
      if (err.message.toLowerCase().includes('unauthorized')) {
        setAuthState('unauth');
      } else {
        notify(err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function checkAuth() {
      if (!getToken()) {
        setAuthState('unauth');
        return;
      }
      try {
        await api.verify();
        setAuthState('auth');
        loadSites();
      } catch {
        clearToken();
        setAuthState('unauth');
      }
    }
    checkAuth();
  }, []);

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        (s.domain || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.whatsapp || '').toLowerCase().includes(q)
    );
  }, [sites, search]);

  async function handleSaveModal(payload) {
    if (modalSite) {
      const { site } = await api.updateSite(modalSite.id, payload);
      setSites((prev) => prev.map((s) => (s.id === site.id ? site : s)));
      notify(`"${site.name}" updated!`);
    } else {
      const { site } = await api.createSite(payload);
      setSites((prev) => [site, ...prev]);
      notify(`"${site.name}" added!`);
    }
  }

  async function handleQuickSave(id, payload) {
    try {
      const { site } = await api.updateSite(id, payload);
      setSites((prev) => prev.map((s) => (s.id === site.id ? site : s)));
      notify(`Number updated for "${site.name}"!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleDelete(site) {
    if (!window.confirm(`Kya aap "${site.name}" ko delete karna chahte hain?`)) {
      return;
    }
    try {
      await api.deleteSite(site.id);
      setSites((prev) => prev.filter((s) => s.id !== site.id));
      notify(`"${site.name}" deleted.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function handleLogout() {
    clearToken();
    setAuthState('unauth');
    setSites([]);
  }

  if (authState === 'checking') {
    return (
      <div className="login-wrap">
        <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
      </div>
    );
  }

  if (authState === 'unauth') {
    return (
      <LoginScreen
        onSuccess={() => {
          setAuthState('auth');
          loadSites();
        }}
      />
    );
  }

  const activeCount = sites.filter((s) => s.active).length;

  return (
    <div className="container">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Phone size={20} />
          </div>
          <div>
            <h1>Site Number Manager</h1>
            <p>Ek jagah se apni saari websites ke numbers update karein</p>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setModalSite(null);
              setShowSiteModal(true);
            }}
          >
            <Plus size={16} />
            Add Website
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search website name, ID, domain, or number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="stats-pills">
          <div className="pill">
            Total Websites: <strong>{sites.length}</strong>
          </div>
          <div className="pill">
            Active: <strong>{activeCount}</strong>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Websites load ho rahi hain...</p>
        </div>
      ) : filteredSites.length === 0 ? (
        <div className="empty-state">
          <Globe size={36} color="var(--text-muted)" />
          <h3>{sites.length === 0 ? 'Abhi koi website add nahi hai' : 'Koi result nahi mila'}</h3>
          <p>
            {sites.length === 0
              ? 'Apni pehli frontend website add karein, uska number save karein, aur 1-line script apni site me lagayein.'
              : 'Apni search query badal kar dekhein.'}
          </p>
          {sites.length === 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setModalSite(null);
                setShowSiteModal(true);
              }}
            >
              <Plus size={16} />
              Add First Website
            </button>
          )}
        </div>
      ) : (
        <div className="site-list">
          {filteredSites.map((site) => (
            <SiteCard
              key={site.id}
              site={site}
              onQuickSave={handleQuickSave}
              onEdit={(s) => {
                setModalSite(s);
                setShowSiteModal(true);
              }}
              onDelete={handleDelete}
              onShowEmbed={(s) => setEmbedSite(s)}
            />
          ))}
        </div>
      )}

      {showSiteModal && (
        <SiteModal
          site={modalSite}
          onClose={() => setShowSiteModal(false)}
          onSave={handleSaveModal}
        />
      )}

      {embedSite && (
        <EmbedModal site={embedSite} onClose={() => setEmbedSite(null)} />
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
