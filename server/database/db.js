import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool, { initializeDatabaseSchema } from './mysql_db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, 'db_data.json');

const initialTables = {
  users: [],
  admins: [],
  categories: [],
  services: [],
  service_fields: [],
  service_documents: [],
  applications: [],
  application_field_values: [],
  application_documents: [],
  payments: [],
  application_status_history: [],
  contact_messages: [],
  career_applications: [],
  banners: [],
  notifications: [],
  document_audit_history: [],
  site_settings: [],
  popup_updates: []
};

class TiDBSupportedDatabase {
  constructor() {
    this.data = { ...initialTables };
    this._inTransaction = false;
    this.init();
  }

  async init() {
    this.data = { ...initialTables };
    try {
      const tmpFile = path.join('/tmp', 'db_data.json');
      const targetFile = (process.env.VERCEL && fs.existsSync(tmpFile)) ? tmpFile : DB_FILE;
      if (fs.existsSync(targetFile)) {
        const raw = fs.readFileSync(targetFile, 'utf8');
        this.data = { ...initialTables, ...JSON.parse(raw) };
      }
      if (Array.isArray(this.data.services)) {
        this.data.services.forEach((s, idx) => {
          if (s.display_order === undefined || s.display_order === null) {
            s.display_order = idx + 1;
          }
        });
        this.data.services.sort((a, b) => {
          const catDiff = (Number(a.category_id) || 99) - (Number(b.category_id) || 99);
          if (catDiff !== 0) return catDiff;
          return (Number(a.display_order) || 999) - (Number(b.display_order) || 999) || (a.id - b.id);
        });
      }
    } catch (err) {
      console.warn('[DB INIT WARNING] Using initial memory state:', err.message);
    }

    // Connect & load sync from TiDB Cloud MySQL
    try {
      await initializeDatabaseSchema();
      this._tableColumns = {};
      await this.syncFromTiDB();
    } catch (e) {
      console.error('[TiDB SYNC INIT ERROR]', e.message);
    }
  }

  async getTableColumns(tableName) {
    if (!this._tableColumns) this._tableColumns = {};
    if (this._tableColumns[tableName]) return this._tableColumns[tableName];
    try {
      const [cols] = await pool.query(`DESCRIBE ${tableName}`);
      this._tableColumns[tableName] = new Set(cols.map(c => c.Field));
      return this._tableColumns[tableName];
    } catch (e) {
      return null;
    }
  }

  async syncFromTiDB() {
    try {
      const conn = await pool.getConnection();
      try {
        const tables = ['users', 'admins', 'categories', 'services', 'applications', 'payments', 'contact_messages', 'career_applications', 'banners', 'notifications', 'application_documents', 'application_field_values', 'site_settings', 'popup_updates'];
        for (const tbl of tables) {
          try {
            const [rows] = await conn.query(`SELECT * FROM ${tbl}`);
            const parsedRows = (rows || []).map(r => {
              const obj = { ...r };
              for (const key of Object.keys(obj)) {
                if (typeof obj[key] === 'string' && (obj[key].startsWith('{') || obj[key].startsWith('['))) {
                  try {
                    obj[key] = JSON.parse(obj[key]);
                  } catch (e) {}
                }
              }
              return obj;
            });

            if (tbl === 'applications') {
              this.data['applications'] = parsedRows.sort((a, b) => (b.id || 0) - (a.id || 0));
            } else if (tbl === 'services') {
              if (parsedRows.length > 0) {
                parsedRows.forEach((s, idx) => {
                  if (s.display_order === undefined || s.display_order === null) {
                    s.display_order = idx + 1;
                  }
                });
                parsedRows.sort((a, b) => (Number(a.category_id) || 99) - (Number(b.category_id) || 99) || (Number(a.display_order) || 999999) - (Number(b.display_order) || 999999) || (a.id - b.id));
                this.data['services'] = parsedRows;

                // Rebuild service_documents strictly from TiDB services.documents_json so stale local seed docs never resurrect
                const rebuiltDocs = [];
                let docAutoId = 1;
                parsedRows.forEach(s => {
                  const rawDocs = Array.isArray(s.documents_json) ? s.documents_json : [];
                  rawDocs.forEach(d => {
                    const docName = typeof d === 'string' ? d : (d?.document_name || d?.name);
                    if (!docName) return;
                    const isReq = (typeof d === 'object' && (d.is_required === 0 || d.is_required === false || d.is_required === '0' || d.required === false || d.required === 0)) ? 0 : 1;
                    rebuiltDocs.push({
                      id: docAutoId++,
                      service_id: s.id,
                      document_name: docName,
                      description: (typeof d === 'object' && d.description) ? d.description : (isReq ? `Upload clear copy of ${docName}` : `Upload clear copy of ${docName} (Optional)`),
                      is_required: isReq
                    });
                  });
                });
                this.data['service_documents'] = rebuiltDocs;

                // Rebuild service_fields from TiDB services.fields_json so Admin/DB field changes persist across restarts
                const existingFieldsByService = new Map();
                (this.data['service_fields'] || []).forEach(f => {
                  const list = existingFieldsByService.get(f.service_id) || [];
                  list.push(f);
                  existingFieldsByService.set(f.service_id, list);
                });
                const rebuiltFields = [];
                let fieldAutoId = 1;
                parsedRows.forEach(s => {
                  if (Array.isArray(s.fields_json) && s.fields_json.length > 0) {
                    s.fields_json.forEach((f, fIdx) => {
                      const label = f.field_label || f.label || f.name || `Field ${fIdx + 1}`;
                      const isReq = (f.is_required === 0 || f.is_required === false || f.is_required === '0' || f.is_required === 'false' || f.required === 0 || f.required === false) ? 0 : 1;
                      const opts = f.options || f.options_json || null;
                      rebuiltFields.push({
                        id: fieldAutoId++,
                        service_id: s.id,
                        field_name: f.field_name || f.name || label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                        field_label: label,
                        field_type: f.field_type || f.type || 'text',
                        is_required: isReq,
                        options: opts,
                        options_json: opts,
                        default_value: f.default_value || '',
                        placeholder: f.placeholder || '',
                        helpText: f.helpText || '',
                        sort_order: f.sort_order || (fIdx + 1)
                      });
                    });
                  } else if (existingFieldsByService.has(s.id)) {
                    existingFieldsByService.get(s.id).forEach(f => {
                      rebuiltFields.push({ ...f, id: fieldAutoId++ });
                    });
                  }
                });
                this.data['service_fields'] = rebuiltFields;
              }
            } else if (tbl === 'categories') {
              if (parsedRows.length > 0) {
                this.data['categories'] = parsedRows;
              }
            } else if (tbl === 'admins') {
              if (parsedRows.length > 0) {
                this.data['admins'] = parsedRows;
              }
            } else if (tbl === 'banners') {
              if (parsedRows.length > 0) {
                this.data['banners'] = parsedRows;
              } else {
                const defaultBanners = (this.data['banners'] && this.data['banners'].length > 0) ? [...this.data['banners']] : [
                  {
                    title: 'Government Services at Your Doorstep',
                    description: 'Apply for Community, Birth, Income & Residence Certificates online with instant tracking.',
                    image_url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?q=80&w=1200&auto=format&fit=crop',
                    link_url: '/services',
                    duration_seconds: 5,
                    status: 'Active',
                    display_order: 1
                  },
                  {
                    title: 'Fast-Track Aadhaar & Ration Card Portals',
                    description: 'Update your biometric details, mobile number, and address seamlessly.',
                    image_url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1200&auto=format&fit=crop',
                    link_url: '/category/aadhaar',
                    duration_seconds: 6,
                    status: 'Active',
                    display_order: 2
                  },
                  {
                    title: 'TNeGA Verified Digital Documentation',
                    description: 'Upload, inspect, and download official certificate records with automated SMS notifications.',
                    image_url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
                    link_url: '/track',
                    duration_seconds: 5,
                    status: 'Active',
                    display_order: 3
                  }
                ];
                this.data['banners'] = [];
                for (const b of defaultBanners) {
                  this.insert('banners', b);
                }
              }
            } else if (tbl === 'popup_updates') {
              if (parsedRows.length > 0) {
                this.data['popup_updates'] = parsedRows;
              } else {
                const defaultPopups = (this.data['popup_updates'] && this.data['popup_updates'].length > 0) ? [...this.data['popup_updates']] : [
                  {
                    title: 'New Welfare Schemes & Fast-Track Digital E-Seva',
                    content: 'Apply for updated government community certificates, revenue services, and track application lifecycle with instant live updates.',
                    image_url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?q=80&w=1200&auto=format&fit=crop',
                    button_text: 'Explore Services',
                    button_url: '/services',
                    badge_text: 'NEW UPDATE',
                    status: 'Active',
                    display_order: 1
                  }
                ];
                this.data['popup_updates'] = [];
                for (const p of defaultPopups) {
                  this.insert('popup_updates', p);
                }
              }
            } else {
              // Operational tables (users, payments, contact_messages, career_applications, notifications, application_documents, application_field_values, etc.)
              this.data[tbl] = parsedRows;
            }
          } catch (e) {
            console.warn(`[SYNC WARNING] Table ${tbl}:`, e.message);
          }
        }
        this.saveLocal();
        console.log('✅ [TiDB CLOUD] Successfully loaded & synchronized tables from TiDB Cloud MySQL!');
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('Failed to sync from TiDB:', err.message);
    }
  }

  saveLocal() {
    try {
      const targetPath = process.env.VERCEL ? path.join('/tmp', 'db_data.json') : DB_FILE;
      fs.writeFileSync(targetPath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {}
  }

  all(tableName, filterFn = null) {
    const list = this.data[tableName] || [];
    if (!filterFn) return [...list];
    return list.filter(filterFn);
  }

  get(tableName, filterFn) {
    const list = this.data[tableName] || [];
    return list.find(filterFn) || null;
  }

  insert(tableName, row) {
    if (!this.data[tableName]) {
      this.data[tableName] = [];
    }
    const maxId = this.data[tableName].reduce((max, item) => Math.max(max, item.id || 0), 0);
    const newRow = {
      id: maxId + 1,
      created_at: new Date().toISOString(),
      ...row
    };

    if (tableName === 'applications') {
      newRow.user_name = newRow.user_name || newRow.applicant_name || 'Citizen';
      newRow.applicant_name = newRow.user_name;
      newRow.user_email = newRow.user_email || newRow.applicant_email || '';
      newRow.applicant_email = newRow.user_email;
      newRow.user_phone = newRow.user_phone || newRow.applicant_phone || '';
      newRow.applicant_phone = newRow.user_phone;
      newRow.total_fee = newRow.total_fee !== undefined ? newRow.total_fee : (newRow.fee_amount || 0);
      newRow.fee_amount = newRow.total_fee;
      newRow.admin_remarks = newRow.admin_remarks || newRow.remarks || '';
      newRow.remarks = newRow.admin_remarks;
    }

    this.data[tableName].push(newRow);
    if (!this._inTransaction) {
      this.saveLocal();
    }

    // Async save to TiDB Cloud with safe error boundary
    this.persistInsertToTiDB(tableName, newRow).catch(err => {
      console.warn(`[TiDB PERSIST INSERT WARNING] ${tableName}:`, err.message);
    });

    return newRow;
  }

  async persistInsertToTiDB(tableName, row) {
    try {
      const allowedTables = ['users', 'admins', 'categories', 'services', 'applications', 'payments', 'contact_messages', 'career_applications', 'banners', 'notifications', 'application_documents', 'application_field_values', 'site_settings', 'popup_updates'];
      if (!allowedTables.includes(tableName)) return;

      const validCols = await this.getTableColumns(tableName);
      const cleanRow = { ...row };

      if (tableName === 'applications') {
        cleanRow.user_name = cleanRow.user_name || cleanRow.applicant_name;
        cleanRow.applicant_name = cleanRow.user_name || cleanRow.applicant_name;
        cleanRow.user_email = cleanRow.user_email || cleanRow.applicant_email;
        cleanRow.applicant_email = cleanRow.user_email || cleanRow.applicant_email;
        cleanRow.user_phone = cleanRow.user_phone || cleanRow.applicant_phone;
        cleanRow.applicant_phone = cleanRow.user_phone || cleanRow.applicant_phone;
        cleanRow.total_fee = cleanRow.total_fee !== undefined ? cleanRow.total_fee : (cleanRow.fee_amount || 0);
        cleanRow.fee_amount = cleanRow.total_fee;
        cleanRow.admin_remarks = cleanRow.admin_remarks || cleanRow.remarks || '';
        cleanRow.remarks = cleanRow.admin_remarks;
      }

      // Filter only columns that physically exist in the TiDB table (keep id if table requires it or it's explicitly set)
      const keys = Object.keys(cleanRow).filter(k => (!validCols || validCols.has(k)) && cleanRow[k] !== undefined);
      if (keys.length === 0) return;

      const formatVal = (k, v) => {
        if ((k === 'created_at' || k === 'updated_at') && typeof v === 'string' && v.includes('T')) {
          return v.slice(0, 19).replace('T', ' ');
        }
        return (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
      };

      const values = keys.map(k => formatVal(k, cleanRow[k]));
      const placeholders = keys.map(() => '?').join(', ');
      const updateCols = keys.filter(k => k !== 'id').map(k => `${k} = VALUES(${k})`).join(', ');

      const sql = updateCols
        ? `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updateCols}`
        : `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
      const [result] = await pool.query(sql, values);
      if (result && result.insertId && !row.id) {
        row.id = result.insertId;
      }
    } catch (e) {
      console.warn(`[TiDB SQL INSERT ERROR] ${tableName}:`, e.message);
    }
  }

  update(tableName, filterFn, updates) {
    if (!this.data[tableName]) return null;
    let updatedCount = 0;
    this.data[tableName] = this.data[tableName].map(item => {
      if (filterFn(item)) {
        updatedCount++;
        const updatedItem = {
          ...item,
          ...updates,
          updated_at: new Date().toISOString()
        };

        if (tableName === 'applications') {
          if (updatedItem.user_name) updatedItem.applicant_name = updatedItem.user_name;
          if (updatedItem.user_email) updatedItem.applicant_email = updatedItem.user_email;
          if (updatedItem.user_phone) updatedItem.applicant_phone = updatedItem.user_phone;
          if (updatedItem.total_fee !== undefined) updatedItem.fee_amount = updatedItem.total_fee;
          if (updatedItem.admin_remarks) updatedItem.remarks = updatedItem.admin_remarks;
        }

        // Async save to TiDB Cloud
        this.persistUpdateToTiDB(tableName, item.id, updates).catch(err => {
          console.warn(`[TiDB PERSIST UPDATE WARNING] ${tableName}:`, err.message);
        });
        return updatedItem;
      }
      return item;
    });
    if (updatedCount > 0 && !this._inTransaction) this.saveLocal();
    return updatedCount;
  }

  async persistUpdateToTiDB(tableName, id, updates) {
    try {
      const allowedTables = ['users', 'admins', 'categories', 'services', 'applications', 'payments', 'contact_messages', 'career_applications', 'banners', 'notifications', 'application_documents', 'application_field_values', 'site_settings', 'popup_updates'];
      if (!allowedTables.includes(tableName) || !id) return;

      const validCols = await this.getTableColumns(tableName);
      const cleanUpdates = { ...updates };

      if (tableName === 'applications') {
        if (cleanUpdates.user_name) cleanUpdates.applicant_name = cleanUpdates.user_name;
        if (cleanUpdates.user_email) cleanUpdates.applicant_email = cleanUpdates.user_email;
        if (cleanUpdates.user_phone) cleanUpdates.applicant_phone = cleanUpdates.user_phone;
        if (cleanUpdates.total_fee !== undefined) cleanUpdates.fee_amount = cleanUpdates.total_fee;
        if (cleanUpdates.admin_remarks) cleanUpdates.remarks = cleanUpdates.admin_remarks;
      }

      // Filter only columns that exist in TiDB table
      const keys = Object.keys(cleanUpdates).filter(k => k !== 'id' && (!validCols || validCols.has(k)) && cleanUpdates[k] !== undefined);
      if (keys.length === 0) return;

      const formatVal = (k, v) => {
        if ((k === 'created_at' || k === 'updated_at') && typeof v === 'string' && v.includes('T')) {
          return v.slice(0, 19).replace('T', ' ');
        }
        return (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
      };

      const setClause = keys.map(k => `${k} = ?`).join(', ');
      const values = keys.map(k => formatVal(k, cleanUpdates[k]));
      values.push(id);

      const sql = `UPDATE ${tableName} SET ${setClause} WHERE id = ?`;
      const [result] = await pool.query(sql, values);
      if (result && result.affectedRows === 0) {
        const memRow = (this.data[tableName] || []).find(r => r.id === id);
        if (memRow) {
          await this.persistInsertToTiDB(tableName, memRow);
        }
      }
    } catch (e) {
      console.warn(`[TiDB SQL UPDATE ERROR] ${tableName}:`, e.message);
    }
  }

  delete(tableName, filterFn) {
    if (!this.data[tableName]) return 0;
    const initialLen = this.data[tableName].length;
    const itemsToDelete = this.data[tableName].filter(item => filterFn(item));
    this.data[tableName] = this.data[tableName].filter(item => !filterFn(item));
    const removedCount = initialLen - this.data[tableName].length;
    if (removedCount > 0) {
      if (!this._inTransaction) {
        this.saveLocal();
      }
      itemsToDelete.forEach(item => {
        if (item.id) {
          pool.query(`DELETE FROM ${tableName} WHERE id = ?`, [item.id]).catch(() => {});
        }
      });
    }
    return removedCount;
  }

  generateNextApplicationNumber(prefix = 'ESV-2026') {
    const list = this.data['applications'] || [];
    let maxSeq = 0;
    const regex = new RegExp(`^${prefix}-(\\d+)$`);
    
    for (const app of list) {
      if (app.application_number) {
        const match = app.application_number.match(regex);
        if (match) {
          const seq = parseInt(match[1], 10);
          if (!isNaN(seq) && seq > maxSeq) {
            maxSeq = seq;
          }
        }
      }
    }

    const nextSeq = maxSeq + 1;
    return `${prefix}-${String(nextSeq).padStart(6, '0')}`;
  }

  async transaction(fn) {
    const snapshot = JSON.parse(JSON.stringify(this.data));
    this._inTransaction = true;
    try {
      const result = await fn();
      this._inTransaction = false;
      this.saveLocal();
      return result;
    } catch (err) {
      this.data = snapshot;
      this._inTransaction = false;
      this.saveLocal();
      throw err;
    }
  }

  read() {
    return this.data;
  }

  reset() {
    this.data = { ...initialTables };
    this.saveLocal();
  }
}

export const db = new TiDBSupportedDatabase();
