const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { checkPassword, createAuthToken, requireAuth } = require('./auth');
const store = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

// Allow any frontend website to fetch public numbers & embed.js
const publicCors = cors({
  origin: '*',
  methods: ['GET', 'OPTIONS'],
});

// --- Health Check ---
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    storage: store.getStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

// --- Public API (for frontend websites) ---
app.options('/api/public/sites/:slug', publicCors);
app.get('/api/public/sites/:slug', publicCors, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  try {
    const site = await store.getSiteBySlug(req.params.slug);
    if (!site || !site.active) {
      return res.status(404).json({ error: 'Site not found or inactive' });
    }

    const digitsOnly = (val) => String(val || '').replace(/[^\d+]/g, '');
    const waDigits = (val) => String(val || '').replace(/\D/g, '');

    res.json({
      slug: site.slug,
      name: site.name,
      phone: site.phone,
      tel: digitsOnly(site.phone),
      whatsapp: site.whatsapp || site.phone,
      whatsappDigits: waDigits(site.whatsapp || site.phone),
      updatedAt: site.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Embed Script (1-line script for any frontend website) ---
app.options('/embed.js', publicCors);
app.get('/embed.js', publicCors, (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const script = `(function () {
  var currentScript = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  if (!currentScript) return;
  var siteSlug = currentScript.getAttribute('data-site');
  if (!siteSlug) return;

  var scriptUrl;
  try {
    scriptUrl = new URL(currentScript.src);
  } catch (e) {
    return;
  }

  var apiUrl = scriptUrl.origin + '/api/public/sites/' + encodeURIComponent(siteSlug) + '?t=' + Date.now();

  function applyNumbers(data) {
    if (!data) return;
    var phone = data.phone || '';
    var tel = data.tel || phone.replace(/[^\\d+]/g, '');
    var waDigits = data.whatsappDigits || (data.whatsapp || phone).replace(/\\D/g, '');

    var phoneEls = document.querySelectorAll('[data-phone], .dynamic-phone');
    for (var i = 0; i < phoneEls.length; i++) {
      if (phone) phoneEls[i].textContent = phone;
    }

    var telLinks = document.querySelectorAll('a[data-phone-link], a.dynamic-phone-link');
    for (var j = 0; j < telLinks.length; j++) {
      if (tel) telLinks[j].setAttribute('href', 'tel:' + tel);
      if (telLinks[j].hasAttribute('data-phone-text') && phone) {
        telLinks[j].textContent = phone;
      }
    }

    var waLinks = document.querySelectorAll('a[data-whatsapp-link], a.dynamic-whatsapp-link');
    for (var k = 0; k < waLinks.length; k++) {
      if (waDigits) {
        var customMsg = waLinks[k].getAttribute('data-whatsapp-text');
        var waUrl = 'https://wa.me/' + waDigits + (customMsg ? '?text=' + encodeURIComponent(customMsg) : '');
        waLinks[k].setAttribute('href', waUrl);
      }
    }

    try {
      window.dispatchEvent(new CustomEvent('siteNumberLoaded', { detail: data }));
    } catch (e) {}
  }

  function load() {
    fetch(apiUrl, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) applyNumbers(data); })
      .catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();`;

  res.send(script);
});

// --- Admin Auth ---
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body || {};
  if (!checkPassword(password)) {
    return res.status(401).json({ error: 'Galat password. Dobara try karein.' });
  }
  const token = createAuthToken();
  res.json({ token });
});

app.get('/api/auth/verify', requireAuth, (req, res) => {
  res.json({ valid: true });
});

// --- Admin Sites CRUD ---
app.get('/api/sites', requireAuth, async (req, res) => {
  try {
    const sites = await store.getAllSites();
    res.json({ sites });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sites', requireAuth, async (req, res) => {
  try {
    const site = await store.createSite(req.body || {});
    res.status(201).json({ site });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/sites/:id', requireAuth, async (req, res) => {
  try {
    const updated = await store.updateSite(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: 'Website not found' });
    }
    res.json({ site: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/sites/:id', requireAuth, async (req, res) => {
  try {
    const deleted = await store.deleteSite(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Website not found' });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Serve React Frontend ---
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send(
      '<h2>Backend is running!</h2><p>Run <code>npm run build</code> to build the React dashboard.</p>'
    );
  });
}

store
  .initStore()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err.message);
    process.exit(1);
  });
