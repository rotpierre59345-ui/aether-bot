const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase } = require('../../database/database');
const { successEmbed, errorEmbed, modEmbed, sendLog, logEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulser un membre du serveur')
    .addUserOption(o => o.setName('membre').setDescription('Membre à expulser').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez pas vous expulser vous-même.')], ephemeral: true });
    if (!target.kickable) return interaction.reply({ embeds: [errorEmbed('Je ne peux pas expulser ce membre (hiérarchie des rôles).')], ephemeral: true });

    try {
      await target.send({ embeds: [modEmbed({
        title: `👢 Vous avez été expulsé de **${interaction.guild.name}**`,
        fields: [
          { name: 'Raison', value: reason },
          { name: 'Modérateur', value: interaction.user.tag },
        ],
      })] });
    } catch {}

    await target.kick(reason);
    const caseId = await createCase(interaction.guild.id, target.id, interaction.user.id, 'kick', reason);

    await interaction.reply({ embeds: [successEmbed(`👢 **${target.user.tag}** a été expulsé.\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `👢 Kick | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
