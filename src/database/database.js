const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let db = null;

async function initDatabase() {
  db = await open({
    filename: path.join(dataDir, 'aether.db'),
    driver: sqlite3.Database,
  });

  await db.exec('PRAGMA journal_mode = WAL');
  await db.exec('PRAGMA foreign_keys = ON');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS guild_config (
      guild_id TEXT PRIMARY KEY,
      prefix TEXT DEFAULT '!',
      log_channel TEXT,
      mod_log_channel TEXT,
      welcome_channel TEXT,
      welcome_message TEXT DEFAULT 'Bienvenue {user} sur **{server}** ! Tu es le membre numéro {count}.',
      goodbye_channel TEXT,
      goodbye_message TEXT DEFAULT 'Au revoir {user}, nous te souhaitons bonne chance !',
      muted_role TEXT,
      autorole TEXT,
      suggestion_channel TEXT,
      ticket_category TEXT,
      ticket_log_channel TEXT,
      starboard_channel TEXT,
      starboard_threshold INTEGER DEFAULT 3,
      xp_enabled INTEGER DEFAULT 1,
      xp_multiplier REAL DEFAULT 1.0,
      xp_channel TEXT,
      automod_enabled INTEGER DEFAULT 1,
      automod_anti_spam INTEGER DEFAULT 1,
      automod_anti_flood INTEGER DEFAULT 1,
      automod_anti_raid INTEGER DEFAULT 0,
      automod_anti_mention INTEGER DEFAULT 1,
      automod_mention_limit INTEGER DEFAULT 5,
      automod_word_filter INTEGER DEFAULT 0,
      automod_word_list TEXT DEFAULT '[]',
      automod_anti_links INTEGER DEFAULT 0,
      automod_allowed_links TEXT DEFAULT '[]',
      automod_spam_action TEXT DEFAULT 'warn',
      automod_flood_action TEXT DEFAULT 'timeout',
      automod_raid_action TEXT DEFAULT 'kick',
      automod_mention_action TEXT DEFAULT 'warn',
      automod_word_action TEXT DEFAULT 'delete',
      automod_link_action TEXT DEFAULT 'delete',
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      type TEXT NOT NULL,
      reason TEXT DEFAULT 'Aucune raison fournie',
      duration INTEGER,
      active INTEGER DEFAULT 1,
      created_at INTEGER DEFAULT (strftime('%s','now')),
      UNIQUE(guild_id, case_id)
    );

    CREATE TABLE IF NOT EXISTS case_counters (
      guild_id TEXT PRIMARY KEY,
      counter INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      name TEXT NOT NULL,
      content TEXT NOT NULL,
      creator_id TEXT NOT NULL,
      uses INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (strftime('%s','now')),
      UNIQUE(guild_id, name)
    );

    CREATE TABLE IF NOT EXISTS reaction_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      role_id TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s','now')),
      UNIQUE(guild_id, message_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS giveaways (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT,
      prize TEXT NOT NULL,
      winners_count INTEGER DEFAULT 1,
      host_id TEXT NOT NULL,
      end_time INTEGER NOT NULL,
      ended INTEGER DEFAULT 0,
      participants TEXT DEFAULT '[]',
      winners TEXT DEFAULT '[]',
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT,
      author_id TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      response TEXT,
      responder_id TEXT,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      created_at INTEGER DEFAULT (strftime('%s','now')),
      closed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS xp (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      xp INTEGER DEFAULT 0,
      level INTEGER DEFAULT 0,
      messages INTEGER DEFAULT 0,
      last_message INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS level_roles (
      guild_id TEXT NOT NULL,
      level INTEGER NOT NULL,
      role_id TEXT NOT NULL,
      PRIMARY KEY (guild_id, level)
    );

    CREATE TABLE IF NOT EXISTS starboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      original_message_id TEXT NOT NULL,
      starboard_message_id TEXT,
      channel_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      star_count INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (strftime('%s','now')),
      UNIQUE(guild_id, original_message_id)
    );

    CREATE TABLE IF NOT EXISTS starboard_ignored (
      guild_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      type TEXT NOT NULL,
      PRIMARY KEY (guild_id, target_id)
    );

    CREATE TABLE IF NOT EXISTS active_mutes (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      end_time INTEGER,
      PRIMARY KEY (guild_id, user_id)
    );
  `);

  console.log('[DATABASE] Base de données initialisée avec succès.');
  return db;
}

function getDb() {
  if (!db) throw new Error('Base de données non initialisée');
  return db;
}

// Helpers synchrones simulés (wrappés autour de l'API async)
// Pour la compatibilité avec le code existant, on utilise un cache en mémoire pour guild_config
const configCache = new Map();

async function getGuildConfig(guildId) {
  if (configCache.has(guildId)) return configCache.get(guildId);

  let config = await db.get('SELECT * FROM guild_config WHERE guild_id = ?', guildId);
  if (!config) {
    await db.run('INSERT OR IGNORE INTO guild_config (guild_id) VALUES (?)', guildId);
    config = await db.get('SELECT * FROM guild_config WHERE guild_id = ?', guildId);
  }
  try { config.automod_word_list = JSON.parse(config.automod_word_list || '[]'); } catch { config.automod_word_list = []; }
  try { config.automod_allowed_links = JSON.parse(config.automod_allowed_links || '[]'); } catch { config.automod_allowed_links = []; }

  configCache.set(guildId, config);
  // Invalider le cache après 30 secondes
  setTimeout(() => configCache.delete(guildId), 30000);
  return config;
}

async function setGuildConfig(guildId, key, value) {
  await getGuildConfig(guildId);
  configCache.delete(guildId);
  if (typeof value === 'object' && value !== null) value = JSON.stringify(value);
  await db.run(`UPDATE guild_config SET ${key} = ? WHERE guild_id = ?`, value, guildId);
}

async function getNextCaseId(guildId) {
  await db.run('INSERT OR IGNORE INTO case_counters (guild_id, counter) VALUES (?, 0)', guildId);
  await db.run('UPDATE case_counters SET counter = counter + 1 WHERE guild_id = ?', guildId);
  const row = await db.get('SELECT counter FROM case_counters WHERE guild_id = ?', guildId);
  return row.counter;
}

async function createCase(guildId, userId, moderatorId, type, reason, duration = null) {
  const caseId = await getNextCaseId(guildId);
  await db.run(
    'INSERT INTO cases (case_id, guild_id, user_id, moderator_id, type, reason, duration) VALUES (?, ?, ?, ?, ?, ?, ?)',
    caseId, guildId, userId, moderatorId, type, reason || 'Aucune raison fournie', duration
  );
  return caseId;
}

async function getCase(guildId, caseId) {
  return db.get('SELECT * FROM cases WHERE guild_id = ? AND case_id = ?', guildId, caseId);
}

async function getUserCases(guildId, userId) {
  return db.all('SELECT * FROM cases WHERE guild_id = ? AND user_id = ? ORDER BY case_id DESC', guildId, userId);
}

async function deleteCase(guildId, caseId) {
  return db.run('DELETE FROM cases WHERE guild_id = ? AND case_id = ?', guildId, caseId);
}

async function addNote(guildId, userId, moderatorId, content) {
  return db.run('INSERT INTO notes (guild_id, user_id, moderator_id, content) VALUES (?, ?, ?, ?)', guildId, userId, moderatorId, content);
}

async function getNotes(guildId, userId) {
  return db.all('SELECT * FROM notes WHERE guild_id = ? AND user_id = ? ORDER BY id DESC', guildId, userId);
}

async function deleteNote(noteId, guildId) {
  return db.run('DELETE FROM notes WHERE id = ? AND guild_id = ?', noteId, guildId);
}

module.exports = {
  getDb,
  initDatabase,
  getGuildConfig,
  setGuildConfig,
  getNextCaseId,
  createCase,
  getCase,
  getUserCases,
  deleteCase,
  addNote,
  getNotes,
  deleteNote,
};
