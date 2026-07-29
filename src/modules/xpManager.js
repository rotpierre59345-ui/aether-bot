const { getDb, getGuildConfig } = require('../database/database');
const { EmbedBuilder } = require('discord.js');
const { COLORS } = require('../utils/helpers');

const XP_COOLDOWN = 60;
const XP_MIN = 15;
const XP_MAX = 25;

function getXPForLevel(level) {
  return Math.floor(100 * Math.pow(1.5, level));
}

function getLevelFromXP(xp) {
  let level = 0;
  let required = 0;
  while (xp >= required + getXPForLevel(level)) {
    required += getXPForLevel(level);
    level++;
  }
  return level;
}

async function processXP(message, client) {
  const config = await getGuildConfig(message.guild.id);
  if (!config.xp_enabled) return;

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  let userData = await db.get('SELECT * FROM xp WHERE guild_id = ? AND user_id = ?', message.guild.id, message.author.id);

  if (!userData) {
    await db.run('INSERT INTO xp (guild_id, user_id) VALUES (?, ?)', message.guild.id, message.author.id);
    userData = { xp: 0, level: 0, messages: 0, last_message: 0 };
  }

  if (now - userData.last_message < XP_COOLDOWN) return;

  const xpGain = Math.floor((Math.random() * (XP_MAX - XP_MIN + 1) + XP_MIN) * (config.xp_multiplier || 1));
  const newXP = userData.xp + xpGain;
  const newLevel = getLevelFromXP(newXP);

  await db.run(
    'UPDATE xp SET xp = ?, level = ?, messages = messages + 1, last_message = ? WHERE guild_id = ? AND user_id = ?',
    newXP, newLevel, now, message.guild.id, message.author.id
  );

  if (newLevel > userData.level) {
    await handleLevelUp(message, newLevel, config, client);
  }
}

async function handleLevelUp(message, newLevel, config, client) {
  const db = getDb();
  const xpChannel = config.xp_channel ? message.guild.channels.cache.get(config.xp_channel) : message.channel;
  if (xpChannel) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.success)
      .setTitle('🎉 Niveau supérieur !')
      .setDescription(`Félicitations <@${message.author.id}> ! Vous avez atteint le **niveau ${newLevel}** !`)
      .setThumbnail(message.author.displayAvatarURL())
      .setTimestamp();

    await xpChannel.send({ embeds: [embed] }).catch(() => {});
  }

  const levelRoles = await db.all('SELECT * FROM level_roles WHERE guild_id = ? AND level <= ? ORDER BY level DESC', message.guild.id, newLevel);
  for (const lr of levelRoles) {
    const role = message.guild.roles.cache.get(lr.role_id);
    if (role && !message.member.roles.cache.has(role.id)) {
      await message.member.roles.add(role).catch(() => {});
    }
  }
}

module.exports = { processXP, getLevelFromXP, getXPForLevel };
