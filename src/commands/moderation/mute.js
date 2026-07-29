const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createCase, getGuildConfig, getDb } = require('../../database/database');
const { successEmbed, errorEmbed, modEmbed, sendLog, logEmbed, parseDuration, formatDuration } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Rendre muet un membre via le rôle Muted')
    .addUserOption(o => o.setName('membre').setDescription('Membre à muter').setRequired(true))
    .addStringOption(o => o.setName('durée').setDescription('Durée (ex: 1h, 30m, 1d). Vide = permanent').setRequired(false))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const durationStr = interaction.options.getString('durée');
    const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

    if (!target) return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez pas vous muter vous-même.')], ephemeral: true });

    const config = await getGuildConfig(interaction.guild.id);
    let mutedRole = config.muted_role ? interaction.guild.roles.cache.get(config.muted_role) : null;

    if (!mutedRole) {
      try {
        mutedRole = await interaction.guild.roles.create({
          name: 'Muted',
          color: 0x808080,
          reason: 'Création automatique du rôle Muted par AetherBot',
        });
        for (const [, channel] of interaction.guild.channels.cache) {
          await channel.permissionOverwrites.create(mutedRole, {
            SendMessages: false,
            AddReactions: false,
            Speak: false,
          }).catch(() => {});
        }
        const db = getDb();
        await db.run('UPDATE guild_config SET muted_role = ? WHERE guild_id = ?', mutedRole.id, interaction.guild.id);
      } catch {
        return interaction.reply({ embeds: [errorEmbed('Impossible de créer le rôle Muted. Vérifiez mes permissions.')], ephemeral: true });
      }
    }

    if (target.roles.cache.has(mutedRole.id)) {
      return interaction.reply({ embeds: [errorEmbed('Ce membre est déjà muté.')], ephemeral: true });
    }

    const duration = durationStr ? parseDuration(durationStr) : null;
    const endTime = duration ? Math.floor(Date.now() / 1000) + Math.floor(duration / 1000) : null;

    try {
      await target.roles.add(mutedRole, reason);
    } catch {
      return interaction.reply({ embeds: [errorEmbed('Impossible d\'ajouter le rôle Muted. Vérifiez la hiérarchie des rôles.')], ephemeral: true });
    }

    const db = getDb();
    await db.run('INSERT OR REPLACE INTO active_mutes (guild_id, user_id, end_time) VALUES (?, ?, ?)', interaction.guild.id, target.id, endTime);

    const caseId = await createCase(interaction.guild.id, target.id, interaction.user.id, 'mute', reason, duration);
    const durationText = duration ? formatDuration(duration) : 'Permanent';

    try {
      await target.send({ embeds: [modEmbed({
        title: `🔇 Vous avez été muté sur **${interaction.guild.name}**`,
        fields: [
          { name: 'Raison', value: reason },
          { name: 'Durée', value: durationText },
          { name: 'Modérateur', value: interaction.user.tag },
        ],
      })] });
    } catch {}

    await interaction.reply({ embeds: [successEmbed(`🔇 **${target.user.tag}** a été muté.\n**Durée :** ${durationText}\n**Raison :** ${reason}\n**Cas #${caseId}**`)] });

    await sendLog(interaction.guild, 'mod_log_channel', logEmbed({
      title: `🔇 Mute | Cas #${caseId}`,
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: interaction.user.tag, inline: true },
        { name: 'Durée', value: durationText, inline: true },
        { name: 'Raison', value: reason },
      ],
      footer: { text: `ID: ${target.id}` },
    }));
  },
};
