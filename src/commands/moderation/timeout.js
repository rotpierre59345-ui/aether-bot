const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase } = require('../../database/database');
const { successEmbed, errorEmbed, modEmbed, sendLog, logEmbed, parseDuration, formatDuration } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Mettre en timeout un membre (max 28 jours)')
    .addUserOption(o => o.setName('membre').setDescription('Membre à mettre en timeout').setRequired(true))
    .addStringOption(o => o.setName('durée').setDescription('Durée (ex: 10m, 1h, 1d). Max 28j').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const durationStr = interaction.options.getString('durée');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez pas vous mettre en timeout.')], ephemeral: true });

    const duration = parseDuration(durationStr);
    if (!duration) return interaction.reply({ embeds: [errorEmbed('Durée invalide. Exemples : `10m`, `1h`, `1d`')], ephemeral: true });

    const maxDuration = 28 * 24 * 60 * 60 * 1000;
    if (duration > maxDuration) return interaction.reply({ embeds: [errorEmbed('La durée maximale d\'un timeout est de 28 jours.')], ephemeral: true });

    try {
      await target.timeout(duration, reason);
    } catch {
      return interaction.reply({ embeds: [errorEmbed('Impossible de mettre ce membre en timeout. Vérifiez la hiérarchie des rôles.')], ephemeral: true });
    }

    const caseId = await createCase(interaction.guild.id, target.id, interaction.user.id, 'timeout', reason, duration);
    const durationText = formatDuration(duration);

    try {
      await target.send({ embeds: [modEmbed({
        title: `⏱️ Vous avez été mis en timeout sur **${interaction.guild.name}**`,
        fields: [
          { name: 'Raison', value: reason },
          { name: 'Durée', value: durationText },
          { name: 'Modérateur', value: interaction.user.tag },
        ],
      })] });
    } catch {}

    await interaction.reply({ embeds: [successEmbed(`⏱️ **${target.user.tag}** a été mis en timeout.\n**Durée :** ${durationText}\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `⏱️ Timeout | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Durée', value: durationText, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
