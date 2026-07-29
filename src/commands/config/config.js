const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getGuildConfig, setGuildConfig } = require('../../database/database');
const { embed, successEmbed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configurer AetherBot sur ce serveur')
    .addSubcommand(s => s.setName('view').setDescription('Voir la configuration actuelle'))
    .addSubcommand(s => s.setName('logs').setDescription('Configurer le salon de logs')
      .addChannelOption(o => o.setName('salon').setDescription('Salon de logs généraux').setRequired(false))
      .addChannelOption(o => o.setName('mod_logs').setDescription('Salon de logs de modération').setRequired(false)))
    .addSubcommand(s => s.setName('welcome').setDescription('Configurer le message de bienvenue')
      .addChannelOption(o => o.setName('salon').setDescription('Salon de bienvenue').setRequired(false))
      .addStringOption(o => o.setName('message').setDescription('Message (variables: {user}, {server}, {count})').setRequired(false)))
    .addSubcommand(s => s.setName('goodbye').setDescription('Configurer le message d\'au revoir')
      .addChannelOption(o => o.setName('salon').setDescription('Salon d\'au revoir').setRequired(false))
      .addStringOption(o => o.setName('message').setDescription('Message (variables: {user}, {server}, {count})').setRequired(false)))
    .addSubcommand(s => s.setName('autorole').setDescription('Configurer les rôles automatiques')
      .addRoleOption(o => o.setName('rôle').setDescription('Rôle à attribuer automatiquement (vide pour désactiver)').setRequired(false)))
    .addSubcommand(s => s.setName('mutedrole').setDescription('Définir le rôle Muted')
      .addRoleOption(o => o.setName('rôle').setDescription('Rôle Muted').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const config = await getGuildConfig(interaction.guild.id);

    if (sub === 'view') {
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: `⚙️ Configuration de ${interaction.guild.name}`,
        fields: [
          { name: '📋 Logs généraux', value: config.log_channel ? `<#${config.log_channel}>` : 'Non configuré', inline: true },
          { name: '🛡️ Logs modération', value: config.mod_log_channel ? `<#${config.mod_log_channel}>` : 'Non configuré', inline: true },
          { name: '👋 Bienvenue', value: config.welcome_channel ? `<#${config.welcome_channel}>` : 'Non configuré', inline: true },
          { name: '👋 Au revoir', value: config.goodbye_channel ? `<#${config.goodbye_channel}>` : 'Non configuré', inline: true },
          { name: '🎭 Autorole', value: config.autorole ? config.autorole.split(',').map(r => `<@&${r.trim()}>`).join(', ') : 'Non configuré', inline: true },
          { name: '🔇 Rôle Muted', value: config.muted_role ? `<@&${config.muted_role}>` : 'Non configuré', inline: true },
          { name: '💡 Suggestions', value: config.suggestion_channel ? `<#${config.suggestion_channel}>` : 'Non configuré', inline: true },
          { name: '⭐ Starboard', value: config.starboard_channel ? `<#${config.starboard_channel}> (seuil: ${config.starboard_threshold})` : 'Non configuré', inline: true },
          { name: '🎫 Tickets', value: config.ticket_category ? `Catégorie: ${config.ticket_category}` : 'Non configuré', inline: true },
          { name: '🎮 XP', value: config.xp_enabled ? `✅ Activé (x${config.xp_multiplier})` : '❌ Désactivé', inline: true },
        ],
        thumbnail: interaction.guild.iconURL(),
      })], ephemeral: true });
    }

    if (sub === 'logs') {
      const logChannel = interaction.options.getChannel('salon');
      const modLogChannel = interaction.options.getChannel('mod_logs');
      if (logChannel) await setGuildConfig(interaction.guild.id, 'log_channel', logChannel.id);
      if (modLogChannel) await setGuildConfig(interaction.guild.id, 'mod_log_channel', modLogChannel.id);
      const parts = [];
      if (logChannel) parts.push(`Logs généraux → <#${logChannel.id}>`);
      if (modLogChannel) parts.push(`Logs modération → <#${modLogChannel.id}>`);
      return interaction.reply({ embeds: [successEmbed(parts.join('\n') || 'Aucun changement.')] });
    }

    if (sub === 'welcome') {
      const channel = interaction.options.getChannel('salon');
      const message = interaction.options.getString('message');
      if (channel) await setGuildConfig(interaction.guild.id, 'welcome_channel', channel.id);
      if (message) await setGuildConfig(interaction.guild.id, 'welcome_message', message);
      return interaction.reply({ embeds: [successEmbed('Configuration de bienvenue mise à jour.')] });
    }

    if (sub === 'goodbye') {
      const channel = interaction.options.getChannel('salon');
      const message = interaction.options.getString('message');
      if (channel) await setGuildConfig(interaction.guild.id, 'goodbye_channel', channel.id);
      if (message) await setGuildConfig(interaction.guild.id, 'goodbye_message', message);
      return interaction.reply({ embeds: [successEmbed('Configuration d\'au revoir mise à jour.')] });
    }

    if (sub === 'autorole') {
      const role = interaction.options.getRole('rôle');
      await setGuildConfig(interaction.guild.id, 'autorole', role ? role.id : null);
      return interaction.reply({ embeds: [successEmbed(role ? `Autorole défini sur ${role}.` : 'Autorole désactivé.')] });
    }

    if (sub === 'mutedrole') {
      const role = interaction.options.getRole('rôle');
      await setGuildConfig(interaction.guild.id, 'muted_role', role.id);
      return interaction.reply({ embeds: [successEmbed(`Rôle Muted défini sur ${role}.`)] });
    }
  },
};
