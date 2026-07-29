const { PermissionFlagsBits } = require('discord.js');
const { getGuildConfig, createCase, getDb } = require('../database/database');
const { sendLog, logEmbed, COLORS } = require('../utils/helpers');

const spamMap = new Map();
const floodMap = new Map();
const raidMap = new Map();

const SPAM_THRESHOLD = 5;
const FLOOD_THRESHOLD = 7;
const FLOOD_WINDOW = 5000;
const RAID_THRESHOLD = 10;
const RAID_WINDOW = 30000;

async function applyAction(guild, member, action, reason, client) {
  try {
    if (action === 'delete') return;

    if (action === 'warn') {
      await createCase(guild.id, member.id, client.user.id, 'warn', `[AutoMod] ${reason}`);
      try { await member.send(`⚠️ Vous avez reçu un avertissement automatique sur **${guild.name}** : ${reason}`); } catch {}
    }

    if (action === 'timeout') {
      await member.timeout(10 * 60 * 1000, `[AutoMod] ${reason}`);
      await createCase(guild.id, member.id, client.user.id, 'timeout', `[AutoMod] ${reason}`, 10 * 60 * 1000);
    }

    if (action === 'kick') {
      try { await member.send(`👢 Vous avez été expulsé de **${guild.name}** : ${reason}`); } catch {}
      await member.kick(`[AutoMod] ${reason}`);
      await createCase(guild.id, member.id, client.user.id, 'kick', `[AutoMod] ${reason}`);
    }

    if (action === 'ban') {
      try { await member.send(`🔨 Vous avez été banni de **${guild.name}** : ${reason}`); } catch {}
      await guild.members.ban(member.id, { reason: `[AutoMod] ${reason}` });
      await createCase(guild.id, member.id, client.user.id, 'ban', `[AutoMod] ${reason}`);
    }

    await sendLog(guild, 'mod_log_channel', logEmbed({
      title: `🤖 AutoMod — ${action.toUpperCase()}`,
      color: COLORS.warning,
      fields: [
        { name: 'Membre', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Action', value: action, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  } catch (err) {
    console.error('[AUTOMOD] Erreur lors de l\'application de l\'action :', err.message);
  }
}

async function checkAntiSpam(message, config, client) {
  if (!config.automod_anti_spam) return false;

  const key = `${message.guild.id}_${message.author.id}`;
  const now = Date.now();

  if (!spamMap.has(key)) spamMap.set(key, []);
  const history = spamMap.get(key);
  history.push({ content: message.content, time: now });
  if (history.length > 10) history.shift();

  const recent = history.filter(h => now - h.time < 10000 && h.content === message.content);
  if (recent.length >= SPAM_THRESHOLD) {
    spamMap.set(key, []);
    await message.delete().catch(() => {});
    await applyAction(message.guild, message.member, config.automod_spam_action || 'warn', 'Spam détecté', client);
    return true;
  }
  return false;
}

async function checkAntiFlood(message, config, client) {
  if (!config.automod_anti_flood) return false;

  const key = `${message.guild.id}_${message.author.id}`;
  const now = Date.now();

  if (!floodMap.has(key)) floodMap.set(key, []);
  const history = floodMap.get(key).filter(t => now - t < FLOOD_WINDOW);
  history.push(now);
  floodMap.set(key, history);

  if (history.length >= FLOOD_THRESHOLD) {
    floodMap.set(key, []);
    await message.delete().catch(() => {});
    await applyAction(message.guild, message.member, config.automod_flood_action || 'timeout', 'Flood détecté', client);
    return true;
  }
  return false;
}

async function checkAntiMention(message, config, client) {
  if (!config.automod_anti_mention) return false;

  const mentionCount = (message.mentions.users.size || 0) + (message.mentions.roles.size || 0);
  const limit = config.automod_mention_limit || 5;

  if (mentionCount >= limit) {
    await message.delete().catch(() => {});
    await applyAction(message.guild, message.member, config.automod_mention_action || 'warn', `Mentions abusives (${mentionCount} mentions)`, client);
    return true;
  }
  return false;
}

async function checkWordFilter(message, config, client) {
  if (!config.automod_word_filter) return false;

  const wordList = Array.isArray(config.automod_word_list) ? config.automod_word_list : [];
  if (!wordList.length) return false;

  const content = message.content.toLowerCase();
  const found = wordList.find(w => content.includes(w.toLowerCase()));

  if (found) {
    await message.delete().catch(() => {});
    if (config.automod_word_action !== 'delete') {
      await applyAction(message.guild, message.member, config.automod_word_action || 'warn', 'Mot interdit détecté', client);
    }
    return true;
  }
  return false;
}

async function checkAntiLinks(message, config, client) {
  if (!config.automod_anti_links) return false;

  const urlRegex = /(https?:\/\/[^\s]+)/gi;
  if (!urlRegex.test(message.content)) return false;

  const allowedLinks = Array.isArray(config.automod_allowed_links) ? config.automod_allowed_links : [];
  const urls = message.content.match(/(https?:\/\/[^\s]+)/gi) || [];

  const hasBlockedLink = urls.some(url => {
    return !allowedLinks.some(allowed => url.includes(allowed));
  });

  if (hasBlockedLink) {
    await message.delete().catch(() => {});
    if (config.automod_link_action !== 'delete') {
      await applyAction(message.guild, message.member, config.automod_link_action || 'delete', 'Lien non autorisé', client);
    }
    return true;
  }
  return false;
}

async function checkRaid(member, config, client) {
  if (!config.automod_anti_raid) return false;

  const guildId = member.guild.id;
  const now = Date.now();

  if (!raidMap.has(guildId)) raidMap.set(guildId, []);
  const history = raidMap.get(guildId).filter(t => now - t < RAID_WINDOW);
  history.push(now);
  raidMap.set(guildId, history);

  if (history.length >= RAID_THRESHOLD) {
    raidMap.set(guildId, []);
    const action = config.automod_raid_action || 'kick';
    await applyAction(member.guild, member, action, 'Raid détecté', client);

    await sendLog(member.guild, 'log_channel', logEmbed({
      title: '🚨 RAID DÉTECTÉ',
      color: COLORS.error,
      description: `${RAID_THRESHOLD} membres ont rejoint en moins de ${RAID_WINDOW / 1000} secondes. Action appliquée : **${action}**`,
    }));
    return true;
  }
  return false;
}

async function processMessage(message, client) {
  if (!message.guild || message.author.bot) return;
  if (!message.member) return;

  if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return;

  const config = await getGuildConfig(message.guild.id);
  if (!config.automod_enabled) return;

  if (await checkWordFilter(message, config, client)) return;
  if (await checkAntiLinks(message, config, client)) return;
  if (await checkAntiMention(message, config, client)) return;
  if (await checkAntiSpam(message, config, client)) return;
  if (await checkAntiFlood(message, config, client)) return;
}

module.exports = { processMessage, checkRaid };
