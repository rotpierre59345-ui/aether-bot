const { EmbedBuilder, PermissionsBitField } = require('discord.js');

const COLORS = {
  primary: 0x5865F2,
  success: 0x57F287,
  warning: 0xFEE75C,
  error: 0xED4245,
  info: 0x5865F2,
  moderation: 0xFF6B35,
  log: 0x2F3136,
};

function embed(options = {}) {
  const e = new EmbedBuilder()
    .setColor(options.color || COLORS.primary)
    .setTimestamp();
  if (options.title) e.setTitle(options.title);
  if (options.description) e.setDescription(options.description);
  if (options.footer) e.setFooter({ text: options.footer.text || options.footer, iconURL: options.footer.iconURL });
  if (options.thumbnail) e.setThumbnail(options.thumbnail);
  if (options.image) e.setImage(options.image);
  if (options.author) e.setAuthor(options.author);
  if (options.fields) e.addFields(options.fields);
  return e;
}

function successEmbed(description, title = null) {
  return embed({ color: COLORS.success, title: title || '✅ Succès', description });
}

function errorEmbed(description, title = null) {
  return embed({ color: COLORS.error, title: title || '❌ Erreur', description });
}

function warnEmbed(description, title = null) {
  return embed({ color: COLORS.warning, title: title || '⚠️ Attention', description });
}

function modEmbed(options = {}) {
  return embed({ color: COLORS.moderation, ...options });
}

function logEmbed(options = {}) {
  return embed({ color: COLORS.log, ...options });
}

function parseDuration(str) {
  if (!str) return null;
  const ms = require('ms');
  const result = ms(str);
  return isNaN(result) ? null : result;
}

function formatDuration(ms) {
  if (!ms) return 'Permanent';
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}j ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function formatTimestamp(ts) {
  if (!ts) return 'N/A';
  return `<t:${Math.floor(ts)}:F>`;
}

function hasPermission(member, permission) {
  return member.permissions.has(PermissionsBitField.Flags[permission] || permission);
}

function isModerator(member) {
  return member.permissions.has(PermissionsBitField.Flags.ManageMessages) ||
    member.permissions.has(PermissionsBitField.Flags.Administrator);
}

function isAdmin(member) {
  return member.permissions.has(PermissionsBitField.Flags.Administrator) ||
    member.guild.ownerId === member.id;
}

function replaceVariables(text, member, guild) {
  return text
    .replace(/{user}/g, `<@${member.id}>`)
    .replace(/{username}/g, member.user?.username || member.username || 'Utilisateur')
    .replace(/{server}/g, guild.name)
    .replace(/{count}/g, guild.memberCount)
    .replace(/{id}/g, member.id);
}

async function sendLog(guild, channelKey, embedData, config = null) {
  try {
    const { getGuildConfig } = require('../database/database');
    const cfg = config || await getGuildConfig(guild.id);
    const channelId = cfg[channelKey];
    if (!channelId) return;
    const channel = guild.channels.cache.get(channelId);
    if (!channel) return;
    await channel.send({ embeds: [embedData] });
  } catch (err) {
    // Silencieux si le salon n'existe plus
  }
}

function caseTypeEmoji(type) {
  const map = {
    warn: '⚠️',
    mute: '🔇',
    timeout: '⏱️',
    kick: '👢',
    ban: '🔨',
    unban: '🔓',
    unmute: '🔊',
    note: '📝',
  };
  return map[type] || '📋';
}

function caseTypeColor(type) {
  const map = {
    warn: COLORS.warning,
    mute: 0x9B59B6,
    timeout: 0xE67E22,
    kick: 0xE74C3C,
    ban: COLORS.error,
    unban: COLORS.success,
    unmute: COLORS.success,
    note: COLORS.info,
  };
  return map[type] || COLORS.primary;
}

module.exports = {
  COLORS,
  embed,
  successEmbed,
  errorEmbed,
  warnEmbed,
  modEmbed,
  logEmbed,
  parseDuration,
  formatDuration,
  formatTimestamp,
  hasPermission,
  isModerator,
  isAdmin,
  replaceVariables,
  sendLog,
  caseTypeEmoji,
  caseTypeColor,
};
