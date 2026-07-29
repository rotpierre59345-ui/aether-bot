const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getDb } = require('../database/database');
const { COLORS } = require('../utils/helpers');

function buildGiveawayEmbed(giveaway, ended = false) {
  const participants = JSON.parse(giveaway.participants || '[]');
  const winners = JSON.parse(giveaway.winners || '[]');
  const endTime = giveaway.end_time;

  const embed = new EmbedBuilder()
    .setTitle(`🎉 ${giveaway.prize}`)
    .setColor(ended ? COLORS.error : COLORS.success)
    .setTimestamp();

  if (!ended) {
    embed.setDescription(`Cliquez sur le bouton 🎉 pour participer !\n\n**Se termine :** <t:${endTime}:R>\n**Gagnants :** ${giveaway.winners_count}\n**Participants :** ${participants.length}`)
      .setFooter({ text: 'Organisé par AetherBot' });
  } else {
    const winnersText = winners.length ? winners.map(w => `<@${w}>`).join(', ') : 'Aucun participant';
    embed.setDescription(`**Terminé !**\n\n**Gagnant(s) :** ${winnersText}\n**Participants :** ${participants.length}`)
      .setFooter({ text: 'Giveaway terminé' });
  }

  return embed;
}

function buildGiveawayRow(ended = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('giveaway_enter')
      .setLabel('🎉 Participer')
      .setStyle(ButtonStyle.Success)
      .setDisabled(ended),
  );
}

async function checkExpiredGiveaways(client) {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const expired = await db.all('SELECT * FROM giveaways WHERE ended = 0 AND end_time <= ?', now);

  for (const giveaway of expired) {
    await endGiveaway(giveaway.id, client);
  }
}

async function endGiveaway(giveawayId, client) {
  const db = getDb();
  const giveaway = await db.get('SELECT * FROM giveaways WHERE id = ?', giveawayId);
  if (!giveaway || giveaway.ended) return;

  const participants = JSON.parse(giveaway.participants || '[]');
  const winnersCount = Math.min(giveaway.winners_count, participants.length);
  const winners = [];

  const shuffled = [...participants].sort(() => Math.random() - 0.5);
  for (let i = 0; i < winnersCount; i++) winners.push(shuffled[i]);

  await db.run('UPDATE giveaways SET ended = 1, winners = ? WHERE id = ?', JSON.stringify(winners), giveawayId);

  try {
    const guild = client.guilds.cache.get(giveaway.guild_id);
    if (!guild) return;
    const channel = guild.channels.cache.get(giveaway.channel_id);
    if (!channel) return;

    const msg = giveaway.message_id ? await channel.messages.fetch(giveaway.message_id).catch(() => null) : null;
    if (msg) {
      await msg.edit({ embeds: [buildGiveawayEmbed({ ...giveaway, winners: JSON.stringify(winners) }, true)], components: [buildGiveawayRow(true)] });
    }

    if (winners.length) {
      await channel.send(`🎉 Félicitations ${winners.map(w => `<@${w}>`).join(', ')} ! Vous avez gagné **${giveaway.prize}** !`);
    } else {
      await channel.send(`😔 Personne n'a participé au giveaway **${giveaway.prize}**.`);
    }
  } catch (err) {
    console.error('[GIVEAWAY] Erreur lors de la fin du giveaway :', err.message);
  }
}

async function handleGiveawayButton(interaction, client) {
  if (interaction.customId !== 'giveaway_enter') return;

  const db = getDb();
  const giveaway = await db.get('SELECT * FROM giveaways WHERE message_id = ? AND guild_id = ?', interaction.message.id, interaction.guild.id);

  if (!giveaway) return interaction.reply({ content: 'Ce giveaway est introuvable.', ephemeral: true });
  if (giveaway.ended) return interaction.reply({ content: 'Ce giveaway est terminé.', ephemeral: true });

  const participants = JSON.parse(giveaway.participants || '[]');

  if (participants.includes(interaction.user.id)) {
    const newParticipants = participants.filter(p => p !== interaction.user.id);
    await db.run('UPDATE giveaways SET participants = ? WHERE id = ?', JSON.stringify(newParticipants), giveaway.id);
    return interaction.reply({ content: '❌ Vous avez retiré votre participation au giveaway.', ephemeral: true });
  } else {
    participants.push(interaction.user.id);
    await db.run('UPDATE giveaways SET participants = ? WHERE id = ?', JSON.stringify(participants), giveaway.id);

    const updatedGiveaway = await db.get('SELECT * FROM giveaways WHERE id = ?', giveaway.id);
    await interaction.message.edit({ embeds: [buildGiveawayEmbed(updatedGiveaway)] }).catch(() => {});
    return interaction.reply({ content: '🎉 Vous participez maintenant au giveaway !', ephemeral: true });
  }
}

module.exports = { buildGiveawayEmbed, buildGiveawayRow, checkExpiredGiveaways, endGiveaway, handleGiveawayButton };
