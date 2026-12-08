const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'sites.json');

let usingMongo = false;

const siteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    domain: { type: String, default: '', trim: true },
    phone: { type: String, required: true, trim: true },
    whatsapp: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const SiteModel = mongoose.models.Site || mongoose.model('Site', siteSchema);

function formatMongoDoc(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    domain: doc.domain || '',
    phone: doc.phone,
    whatsapp: doc.whatsapp || doc.phone,
    notes: doc.notes || '',
    active: doc.active !== false,
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : new Date().toISOString(),
  };
}

function normalizeSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function initStore() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    usingMongo = false;
    console.log('MONGODB_URI is empty — using local JSON storage (data/sites.json).');
    return;
  }

  await mongoose.connect(uri);
  usingMongo = true;
  console.log('Connected to MongoDB successfully.');
}

function getStorageMode() {
  return usingMongo ? 'mongodb' : 'json';
}

// --- JSON fallback helpers ---
function ensureJsonStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ sites: [] }, null, 2), 'utf8');
  }
}

function readJsonSites() {
  ensureJsonStore();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.sites) ? parsed.sites : [];
  } catch {
    return [];
  }
}

function writeJsonSites(sites) {
  ensureJsonStore();
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify({ sites }, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

// --- Unified Async CRUD ---
async function getAllSites() {
  if (usingMongo) {
    const docs = await SiteModel.find().sort({ createdAt: -1 }).lean();
    return docs.map(formatMongoDoc);
  }
  return readJsonSites();
}

async function getSiteBySlug(slug) {
  const clean = normalizeSlug(slug);
  if (!clean) return null;
  if (usingMongo) {
    const doc = await SiteModel.findOne({ slug: clean }).lean();
    return formatMongoDoc(doc);
  }
  return readJsonSites().find((s) => s.slug === clean) || null;
}

async function createSite({ name, slug, domain, phone, whatsapp, notes }) {
  const cleanName = String(name || '').trim();
  const cleanSlug = normalizeSlug(slug || cleanName);
  const cleanPhone = String(phone || '').trim();
  const cleanWhatsapp = String(whatsapp || cleanPhone).trim();

  if (!cleanName) throw new Error('Website name is required.');
  if (!cleanSlug) throw new Error('Valid website ID / slug is required.');
  if (!cleanPhone) throw new Error('Mobile number is required.');

  if (usingMongo) {
    const existing = await SiteModel.findOne({ slug: cleanSlug }).lean();
    if (existing) {
      throw new Error(`Website ID "${cleanSlug}" already exists. Use a unique ID.`);
    }
    const doc = await SiteModel.create({
      name: cleanName,
      slug: cleanSlug,
      domain: String(domain || '').trim(),
      phone: cleanPhone,
      whatsapp: cleanWhatsapp,
      notes: String(notes || '').trim(),
      active: true,
    });
    return formatMongoDoc(doc);
  }

  const sites = readJsonSites();
  if (sites.some((s) => s.slug === cleanSlug)) {
    throw new Error(`Website ID "${cleanSlug}" already exists. Use a unique ID.`);
  }
  const now = new Date().toISOString();
  const newSite = {
    id: crypto.randomUUID(),
    name: cleanName,
    slug: cleanSlug,
    domain: String(domain || '').trim(),
    phone: cleanPhone,
    whatsapp: cleanWhatsapp,
    notes: String(notes || '').trim(),
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  sites.unshift(newSite);
  writeJsonSites(sites);
  return newSite;
}

async function updateSite(id, updates) {
  if (usingMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const existing = await SiteModel.findById(id);
    if (!existing) return null;

    const nextSlug =
      updates.slug !== undefined ? normalizeSlug(updates.slug) : existing.slug;
    if (!nextSlug) throw new Error('Valid website ID / slug is required.');

    if (nextSlug !== existing.slug) {
      const dup = await SiteModel.findOne({ slug: nextSlug, _id: { $ne: id } }).lean();
      if (dup) throw new Error(`Website ID "${nextSlug}" already exists.`);
    }

    const nextName =
      updates.name !== undefined ? String(updates.name).trim() : existing.name;
    if (!nextName) throw new Error('Website name is required.');

    existing.name = nextName;
    existing.slug = nextSlug;
    if (updates.domain !== undefined) existing.domain = String(updates.domain).trim();
    if (updates.phone !== undefined) existing.phone = String(updates.phone).trim();
    if (updates.whatsapp !== undefined) existing.whatsapp = String(updates.whatsapp).trim();
    if (updates.notes !== undefined) existing.notes = String(updates.notes).trim();
    if (updates.active !== undefined) existing.active = Boolean(updates.active);

    const saved = await existing.save();
    return formatMongoDoc(saved);
  }

  const sites = readJsonSites();
  const index = sites.findIndex((s) => s.id === id);
  if (index === -1) return null;

  const existing = sites[index];
  const nextSlug =
    updates.slug !== undefined ? normalizeSlug(updates.slug) : existing.slug;
  if (!nextSlug) throw new Error('Valid website ID / slug is required.');
  if (sites.some((s) => s.id !== id && s.slug === nextSlug)) {
    throw new Error(`Website ID "${nextSlug}" already exists.`);
  }

  const nextName =
    updates.name !== undefined ? String(updates.name).trim() : existing.name;
  if (!nextName) throw new Error('Website name is required.');

  const updated = {
    ...existing,
    name: nextName,
    slug: nextSlug,
    domain:
      updates.domain !== undefined ? String(updates.domain).trim() : existing.domain,
    phone:
      updates.phone !== undefined ? String(updates.phone).trim() : existing.phone,
    whatsapp:
      updates.whatsapp !== undefined ? String(updates.whatsapp).trim() : existing.whatsapp,
    notes:
      updates.notes !== undefined ? String(updates.notes).trim() : existing.notes,
    active: updates.active !== undefined ? Boolean(updates.active) : existing.active,
    updatedAt: new Date().toISOString(),
  };

  sites[index] = updated;
  writeJsonSites(sites);
  return updated;
}

async function deleteSite(id) {
  if (usingMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await SiteModel.findByIdAndDelete(id);
    return Boolean(res);
  }

  const sites = readJsonSites();
  const next = sites.filter((s) => s.id !== id);
  if (next.length === sites.length) return false;
  writeJsonSites(next);
  return true;
}

module.exports = {
  initStore,
  getStorageMode,
  getAllSites,
  getSiteBySlug,
  createSite,
  updateSite,
  deleteSite,
  normalizeSlug,
};
