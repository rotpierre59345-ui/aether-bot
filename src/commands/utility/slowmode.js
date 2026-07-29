const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Définir le slowmode d\'un salon')
    .addIntegerOption(o => o.setName('secondes').setDescription('Délai en secondes (0 pour désactiver, max 21600)').setMinValue(0).setMaxValue(21600).setRequired(true))
    .addChannelOption(o => o.setName('salon').setDescription('Salon cible (défaut: salon actuel)').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const seconds = interaction.options.getInteger('secondes');
    const channel = interaction.options.getChannel('salon') || interaction.channel;

    if (!channel.setRateLimitPerUser) {
      return interaction.reply({ embeds: [errorEmbed('Ce salon ne supporte pas le slowmode.')], ephemeral: true });
    }

    await channel.setRateLimitPerUser(seconds, `Slowmode défini par ${interaction.user.tag}`);

    if (seconds === 0) {
      return interaction.reply({ embeds: [successEmbed(`⏱️ Slowmode désactivé dans <#${channel.id}>.`)] });
    }

    const formatTime = (s) => {
      if (s < 60) return `${s} seconde(s)`;
      if (s < 3600) return `${Math.floor(s / 60)} minute(s)`;
      return `${Math.floor(s / 3600)} heure(s)`;
    };

    return interaction.reply({ embeds: [successEmbed(`⏱️ Slowmode défini à **${formatTime(seconds)}** dans <#${channel.id}>.`)] });
  },
};
