const { EmbedBuilder } = require('discord.js');
const { getDb, getGuildConfig } = require('../database/database');
const { COLORS } = require('../utils/helpers');

async function processStarboard(reaction, user, client) {
  if (reaction.emoji.name !== '⭐') return;
  if (!reaction.message.guild) return;
  if (user.bot) return;

  const config = await getGuildConfig(reaction.message.guild.id);
  if (!config.starboard_channel) return;

  const guild = reaction.message.guild;
  const message = reaction.message;

  if (message.channel.id === config.starboard_channel) return;

  const db = getDb();
  const ignored = await db.get('SELECT * FROM starboard_ignored WHERE guild_id = ? AND target_id = ?', guild.id, message.channel.id);
  if (ignored) return;

  const starReaction = message.reactions.cache.get('⭐');
  const starCount = starReaction ? starReaction.count : 0;
  const threshold = config.starboard_threshold || 3;

  if (starCount < threshold) return;

  const starboardChannel = guild.channels.cache.get(config.starboard_channel);
  if (!starboardChannel) return;

  let entry = await db.get('SELECT * FROM starboard WHERE guild_id = ? AND original_message_id = ?', guild.id, message.id);

  const embed = new EmbedBuilder()
    .setColor(0xFFD700)
    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
    .setDescription(message.content || null)
    .addFields({ name: 'Source', value: `[Aller au message](${message.url})`, inline: true })
    .setTimestamp(message.createdAt)
    .setFooter({ text: `⭐ ${starCount} | #${message.channel.name}` });

  const attachment = message.attachments.first();
  if (attachment && attachment.contentType?.startsWith('image/')) {
    embed.setImage(attachment.url);
  }

  if (!entry) {
    const starMsg = await starboardChannel.send({ content: `⭐ **${starCount}** <#${message.channel.id}>`, embeds: [embed] });
    await db.run(
      'INSERT INTO starboard (guild_id, original_message_id, starboard_message_id, channel_id, author_id, star_count) VALUES (?, ?, ?, ?, ?, ?)',
      guild.id, message.id, starMsg.id, message.channel.id, message.author.id, starCount
    );
  } else {
    await db.run('UPDATE starboard SET star_count = ? WHERE id = ?', starCount, entry.id);
    if (entry.starboard_message_id) {
      const starMsg = await starboardChannel.messages.fetch(entry.starboard_message_id).catch(() => null);
      if (starMsg) {
        await starMsg.edit({ content: `⭐ **${starCount}** <#${message.channel.id}>`, embeds: [embed] }).catch(() => {});
      }
    }
  }
}

module.exports = { processStarboard };
