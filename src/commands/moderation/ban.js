const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase, getDb } = require('../../database/database');
const { successEmbed, errorEmbed, modEmbed, sendLog, logEmbed, parseDuration, formatDuration } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannir un membre du serveur')
    .addUserOption(o => o.setName('membre').setDescription('Membre à bannir').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .addStringOption(o => o.setName('durée').setDescription('Durée du ban (ex: 7d). Vide = permanent').setRequired(false))
    .addIntegerOption(o => o.setName('supprimer_messages').setDescription('Supprimer les messages des X derniers jours (0-7)').setMinValue(0).setMaxValue(7).setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre') || interaction.options.getUser('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
    const durationStr = interaction.options.getString('durée');
    const deleteMessageDays = interaction.options.getInteger('supprimer_messages') || 0;

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    const userId = target.id || target.user?.id;
    const userTag = target.user?.tag || target.tag;

    if (userId === interaction.user.id) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez pas vous bannir vous-même.')], ephemeral: true });

    const member = interaction.guild.members.cache.get(userId);
    if (member && !member.bannable) return interaction.reply({ embeds: [errorEmbed('Je ne peux pas bannir ce membre (hiérarchie des rôles).')], ephemeral: true });

    const duration = durationStr ? parseDuration(durationStr) : null;
    const durationText = duration ? formatDuration(duration) : 'Permanent';

    if (member) {
      try {
        await member.send({ embeds: [modEmbed({
          title: `🔨 Vous avez été banni de **${interaction.guild.name}**`,
          fields: [
            { name: 'Raison', value: reason },
            { name: 'Durée', value: durationText },
            { name: 'Modérateur', value: interaction.user.tag },
          ],
        })] });
      } catch {}
    }

    await interaction.guild.members.ban(userId, { reason, deleteMessageSeconds: deleteMessageDays * 86400 });
    const caseId = await createCase(interaction.guild.id, userId, interaction.user.id, 'ban', reason, duration);

    if (duration) {
      const db = getDb();
      const endTime = Math.floor(Date.now() / 1000) + Math.floor(duration / 1000);
      await db.run('INSERT OR REPLACE INTO active_mutes (guild_id, user_id, end_time) VALUES (?, ?, ?)', `ban_${interaction.guild.id}`, userId, endTime);
    }

    await interaction.reply({ embeds: [successEmbed(`🔨 **${userTag}** a été banni.\n**Durée :** ${durationText}\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `🔨 Ban | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${userTag} (${userId})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Durée', value: durationText, inline: true },
        { name: 'Raison', value: reason },
      ],
    }));
  },
};
