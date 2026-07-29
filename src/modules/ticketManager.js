const { PermissionFlagsBits, ChannelType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getDb, getGuildConfig } = require('../database/database');
const { COLORS } = require('../utils/helpers');

async function createTicket(interaction, client) {
  const config = await getGuildConfig(interaction.guild.id);
  const guild = interaction.guild;
  const db = getDb();

  const existing = await db.get('SELECT * FROM tickets WHERE guild_id = ? AND user_id = ? AND status = ?', guild.id, interaction.user.id, 'open');
  if (existing) {
    return interaction.reply({ content: `Vous avez déjà un ticket ouvert : <#${existing.channel_id}>`, ephemeral: true });
  }

  const category = config.ticket_category ? guild.channels.cache.get(config.ticket_category) : null;
  const { count } = await db.get('SELECT COUNT(*) as count FROM tickets WHERE guild_id = ?', guild.id);
  const channelName = `ticket-${(count + 1).toString().padStart(4, '0')}`;

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: category || undefined,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
      { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
    ],
    reason: `Ticket créé par ${interaction.user.tag}`,
  });

  await db.run('INSERT INTO tickets (guild_id, channel_id, user_id) VALUES (?, ?, ?)', guild.id, channel.id, interaction.user.id);

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle('🎫 Ticket ouvert')
    .setDescription(`Bonjour <@${interaction.user.id}> !\n\nMerci d'avoir ouvert un ticket. Un membre du staff vous répondra dès que possible.\n\nDécrivez votre problème ci-dessous.`)
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_close').setLabel('🔒 Fermer le ticket').setStyle(ButtonStyle.Danger),
  );

  await channel.send({ content: `<@${interaction.user.id}>`, embeds: [embed], components: [row] });

  return interaction.reply({ content: `✅ Votre ticket a été créé : <#${channel.id}>`, ephemeral: true });
}

async function closeTicket(interaction, client) {
  const db = getDb();
  const ticket = await db.get('SELECT * FROM tickets WHERE channel_id = ? AND status = ?', interaction.channel.id, 'open');
  if (!ticket) return interaction.reply({ content: 'Ce salon n\'est pas un ticket ouvert.', ephemeral: true });

  const isOwner = ticket.user_id === interaction.user.id;
  const isMod = interaction.member.permissions.has(PermissionFlagsBits.ManageMessages);
  if (!isOwner && !isMod) return interaction.reply({ content: 'Vous n\'avez pas la permission de fermer ce ticket.', ephemeral: true });

  await db.run("UPDATE tickets SET status = 'closed', closed_at = strftime('%s','now') WHERE id = ?", ticket.id);

  await interaction.reply({ content: '🔒 Ticket fermé. Ce salon sera supprimé dans 5 secondes.' });
  setTimeout(async () => {
    await interaction.channel.delete('Ticket fermé').catch(() => {});
  }, 5000);
}

async function handleTicketButton(interaction, client) {
  if (interaction.customId === 'ticket_open') {
    await createTicket(interaction, client);
  } else if (interaction.customId === 'ticket_close') {
    await closeTicket(interaction, client);
  }
}

async function handleTicketSelect(interaction, client) {
  await createTicket(interaction, client);
}

module.exports = { createTicket, closeTicket, handleTicketButton, handleTicketSelect };
