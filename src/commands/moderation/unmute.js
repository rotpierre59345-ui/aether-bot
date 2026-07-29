const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase, getGuildConfig, getDb } = require('../../database/database');
const { successEmbed, errorEmbed, sendLog, logEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Retirer le mute d\'un membre')
    .addUserOption(o => o.setName('membre').setDescription('Membre à démuter').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });

    const config = await getGuildConfig(interaction.guild.id);
    const mutedRole = config.muted_role ? interaction.guild.roles.cache.get(config.muted_role) : null;

    if (!mutedRole || !target.roles.cache.has(mutedRole.id)) {
      return interaction.reply({ embeds: [errorEmbed('Ce membre n\'est pas muté.')], ephemeral: true });
    }

    await target.roles.remove(mutedRole, reason);
    const db = getDb();
    await db.run('DELETE FROM active_mutes WHERE guild_id = ? AND user_id = ?', interaction.guild.id, target.id);

    const caseId = await createCase(interaction.guild.id, target.id, interaction.user.id, 'unmute', reason);

    await interaction.reply({ embeds: [successEmbed(`🔊 **${target.user.tag}** a été démuté.\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `🔊 Unmute | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
