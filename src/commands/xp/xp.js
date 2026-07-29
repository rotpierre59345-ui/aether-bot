const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb, setGuildConfig } = require('../../database/database');
const { successEmbed, errorEmbed } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('xp')
    .setDescription('Configurer le système XP')
    .addSubcommand(s => s.setName('toggle').setDescription('Activer/désactiver le système XP')
      .addBooleanOption(o => o.setName('actif').setDescription('Activer ou désactiver').setRequired(true)))
    .addSubcommand(s => s.setName('multiplier').setDescription('Définir le multiplicateur d\'XP')
      .addNumberOption(o => o.setName('valeur').setDescription('Multiplicateur (0.5 à 5.0)').setMinValue(0.5).setMaxValue(5.0).setRequired(true)))
    .addSubcommand(s => s.setName('channel').setDescription('Salon pour les messages de level up')
      .addChannelOption(o => o.setName('salon').setDescription('Salon (vide pour le salon actuel)').setRequired(false)))
    .addSubcommand(s => s.setName('levelrole').setDescription('Attribuer un rôle à un niveau')
      .addIntegerOption(o => o.setName('niveau').setDescription('Niveau requis').setMinValue(1).setRequired(true))
      .addRoleOption(o => o.setName('rôle').setDescription('Rôle à attribuer (vide pour supprimer)').setRequired(false)))
    .addSubcommand(s => s.setName('reset').setDescription('Réinitialiser l\'XP d\'un membre')
      .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const db = getDb();

    if (sub === 'toggle') {
      const active = interaction.options.getBoolean('actif');
      await setGuildConfig(interaction.guild.id, 'xp_enabled', active ? 1 : 0);
      return interaction.reply({ embeds: [successEmbed(`Système XP ${active ? 'activé' : 'désactivé'}.`)] });
    }

    if (sub === 'multiplier') {
      const value = interaction.options.getNumber('valeur');
      await setGuildConfig(interaction.guild.id, 'xp_multiplier', value);
      return interaction.reply({ embeds: [successEmbed(`Multiplicateur XP défini à **${value}x**.`)] });
    }

    if (sub === 'channel') {
      const channel = interaction.options.getChannel('salon');
      await setGuildConfig(interaction.guild.id, 'xp_channel', channel ? channel.id : null);
      return interaction.reply({ embeds: [successEmbed(channel ? `Messages de level up dans <#${channel.id}>.` : 'Messages de level up dans le salon actuel.')] });
    }

    if (sub === 'levelrole') {
      const level = interaction.options.getInteger('niveau');
      const role = interaction.options.getRole('rôle');

      if (!role) {
        await db.run('DELETE FROM level_roles WHERE guild_id = ? AND level = ?', interaction.guild.id, level);
        return interaction.reply({ embeds: [successEmbed(`Rôle de niveau ${level} supprimé.`)] });
      }

      await db.run('INSERT OR REPLACE INTO level_roles (guild_id, level, role_id) VALUES (?, ?, ?)', interaction.guild.id, level, role.id);
      return interaction.reply({ embeds: [successEmbed(`${role} sera attribué au niveau **${level}**.`)] });
    }

    if (sub === 'reset') {
      const target = interaction.options.getUser('membre');
      await db.run('UPDATE xp SET xp = 0, level = 0, messages = 0 WHERE guild_id = ? AND user_id = ?', interaction.guild.id, target.id);
      return interaction.reply({ embeds: [successEmbed(`XP de **${target.tag}** réinitialisé.`)] });
    }
  },
};
