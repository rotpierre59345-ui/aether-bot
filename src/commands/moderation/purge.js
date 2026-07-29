const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, sendLog, logEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Supprimer des messages en masse')
    .addIntegerOption(o => o.setName('nombre').setDescription('Nombre de messages à supprimer (1-100)').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption(o => o.setName('membre').setDescription('Supprimer uniquement les messages de ce membre').setRequired(false))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const amount = interaction.options.getInteger('nombre');
    const target = interaction.options.getUser('membre');
    const reason = interaction.options.getString('raison') || 'Purge de messages';

    await interaction.deferReply({ ephemeral: true });

    let messages = await interaction.channel.messages.fetch({ limit: 100 });

    // Filtrer les messages de moins de 14 jours (limite Discord)
    const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
    messages = messages.filter(m => m.createdTimestamp > twoWeeksAgo);

    if (target) {
      messages = messages.filter(m => m.author.id === target.id);
    }

    messages = [...messages.values()].slice(0, amount);

    if (messages.length === 0) {
      return interaction.editReply({ embeds: [errorEmbed('Aucun message éligible à la suppression (messages de moins de 14 jours uniquement).')] });
    }

    const deleted = await interaction.channel.bulkDelete(messages, true);

    await interaction.editReply({ embeds: [successEmbed(`🗑️ **${deleted.size}** message(s) supprimé(s)${target ? ` de **${target.tag}**` : ''}.`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: '🗑️ Purge',
      fields: [
        { name: 'Salon', value: `<#${interaction.channel.id}>`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Messages supprimés', value: `${deleted.size}`, inline: true },
        { name: 'Filtre membre', value: target ? target.tag : 'Tous', inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
