const { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { getGuildConfig, setGuildConfig } = require('../../database/database');
const { successEmbed, errorEmbed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Gérer le système de tickets')
    .addSubcommand(s => s.setName('setup').setDescription('Configurer le système de tickets')
      .addChannelOption(o => o.setName('salon').setDescription('Salon où envoyer le message d\'ouverture').setRequired(true))
      .addChannelOption(o => o.setName('catégorie').setDescription('Catégorie pour les tickets').setRequired(false))
      .addChannelOption(o => o.setName('logs').setDescription('Salon de logs des tickets').setRequired(false)))
    .addSubcommand(s => s.setName('open').setDescription('Ouvrir un ticket manuellement'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'setup') {
      const channel = interaction.options.getChannel('salon');
      const category = interaction.options.getChannel('catégorie');
      const logs = interaction.options.getChannel('logs');

      if (category) setGuildConfig(interaction.guild.id, 'ticket_category', category.id);
      if (logs) setGuildConfig(interaction.guild.id, 'ticket_log_channel', logs.id);

      const embed = new EmbedBuilder()
        .setColor(COLORS.primary)
        .setTitle('🎫 Support — Ouvrir un ticket')
        .setDescription('Cliquez sur le bouton ci-dessous pour ouvrir un ticket et contacter le staff.')
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_open')
          .setLabel('🎫 Ouvrir un ticket')
          .setStyle(ButtonStyle.Primary),
      );

      await channel.send({ embeds: [embed], components: [row] });
      return interaction.reply({ embeds: [successEmbed(`Système de tickets configuré dans <#${channel.id}>.`)], ephemeral: true });
    }

    if (sub === 'open') {
      const { createTicket } = require('../../modules/ticketManager');
      await createTicket(interaction, client);
    }
  },
};
