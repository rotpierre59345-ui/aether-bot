const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase } = require('../../database/database');
const { successEmbed, errorEmbed, modEmbed, caseTypeEmoji, sendLog, logEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Avertir un membre du serveur')
    .addUserOption(o => o.setName('membre').setDescription('Membre à avertir').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison de l\'avertissement').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez pas vous avertir vous-même.')], ephemeral: true });
    if (target.id === interaction.client.user.id) return interaction.reply({ embeds: [errorEmbed('Je ne peux pas m\'avertir moi-même.')], ephemeral: true });

    const caseId = await createCase(interaction.guild.id, target.id, interaction.user.id, 'warn', reason);

    // DM au membre
    try {
      await target.send({ embeds: [modEmbed({
        title: `⚠️ Vous avez reçu un avertissement sur **${interaction.guild.name}**`,
        fields: [
          { name: 'Raison', value: reason },
          { name: 'Modérateur', value: interaction.user.tag },
          { name: 'Cas #', value: `${caseId}` },
        ],
      })] });
    } catch {}

    await interaction.reply({ embeds: [successEmbed(`${caseTypeEmoji('warn')} **${target.user.tag}** a été averti.\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    // Log
    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `⚠️ Warn | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
        { name: 'Raison', value: reason },
      ],
      footer: { text: `ID: ${target.id}` },
      thumbnail: target.user.displayAvatarURL(),
    }));
  },
};
