const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase } = require('../../database/database');
const { successEmbed, errorEmbed, sendLog, logEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Débannir un utilisateur du serveur')
    .addStringOption(o => o.setName('user_id').setDescription('ID de l\'utilisateur à débannir').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const userId = interaction.options.getString('user_id');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    // Vérifier que l'ID est valide
    if (!/^\d{17,20}$/.test(userId)) {
      return interaction.reply({ embeds: [errorEmbed('ID d\'utilisateur invalide.')], ephemeral: true });
    }

    let ban;
    try {
      ban = await interaction.guild.bans.fetch(userId);
    } catch {
      return interaction.reply({ embeds: [errorEmbed('Cet utilisateur n\'est pas banni.')], ephemeral: true });
    }

    await interaction.guild.members.unban(userId, reason);
    const caseId = await createCase(interaction.guild.id, userId, interaction.user.id, 'unban', reason);

    await interaction.reply({ embeds: [successEmbed(`🔓 **${ban.user.tag}** a été débanni.\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `🔓 Unban | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${ban.user.tag} (${userId})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
