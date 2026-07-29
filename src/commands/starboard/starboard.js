const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb, getGuildConfig, setGuildConfig } = require('../../database/database');
const { embed, successEmbed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('starboard')
    .setDescription('Configurer le Starboard')
    .addSubcommand(s => s.setName('setup').setDescription('Configurer le salon Starboard')
      .addChannelOption(o => o.setName('salon').setDescription('Salon Starboard').setRequired(true))
      .addIntegerOption(o => o.setName('seuil').setDescription('Nombre minimum d\'étoiles (défaut: 3)').setMinValue(1).setMaxValue(50).setRequired(false)))
    .addSubcommand(s => s.setName('threshold').setDescription('Modifier le seuil d\'étoiles')
      .addIntegerOption(o => o.setName('seuil').setDescription('Nombre minimum d\'étoiles').setMinValue(1).setMaxValue(50).setRequired(true)))
    .addSubcommand(s => s.setName('ignore').setDescription('Ignorer/désignorer un salon')
      .addChannelOption(o => o.setName('salon').setDescription('Salon à ignorer/désignorer').setRequired(true)))
    .addSubcommand(s => s.setName('status').setDescription('Voir la configuration du Starboard'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const config = await getGuildConfig(interaction.guild.id);
    const db = getDb();

    if (sub === 'setup') {
      const channel = interaction.options.getChannel('salon');
      const threshold = interaction.options.getInteger('seuil') || 3;
      await setGuildConfig(interaction.guild.id, 'starboard_channel', channel.id);
      await setGuildConfig(interaction.guild.id, 'starboard_threshold', threshold);
      return interaction.reply({ embeds: [successEmbed(`⭐ Starboard configuré dans <#${channel.id}> avec un seuil de **${threshold}** étoile(s).`)] });
    }

    if (sub === 'threshold') {
      const threshold = interaction.options.getInteger('seuil');
      await setGuildConfig(interaction.guild.id, 'starboard_threshold', threshold);
      return interaction.reply({ embeds: [successEmbed(`⭐ Seuil du Starboard défini à **${threshold}** étoile(s).`)] });
    }

    if (sub === 'ignore') {
      const channel = interaction.options.getChannel('salon');
      const existing = await db.get('SELECT * FROM starboard_ignored WHERE guild_id = ? AND target_id = ?', interaction.guild.id, channel.id);

      if (existing) {
        await db.run('DELETE FROM starboard_ignored WHERE guild_id = ? AND target_id = ?', interaction.guild.id, channel.id);
        return interaction.reply({ embeds: [successEmbed(`<#${channel.id}> n'est plus ignoré par le Starboard.`)] });
      } else {
        await db.run('INSERT INTO starboard_ignored (guild_id, target_id, type) VALUES (?, ?, ?)', interaction.guild.id, channel.id, 'channel');
        return interaction.reply({ embeds: [successEmbed(`<#${channel.id}> est maintenant ignoré par le Starboard.`)] });
      }
    }

    if (sub === 'status') {
      const ignoredChannels = await db.all('SELECT target_id FROM starboard_ignored WHERE guild_id = ? AND type = ?', interaction.guild.id, 'channel');
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: '⭐ Configuration du Starboard',
        fields: [
          { name: 'Salon', value: config.starboard_channel ? `<#${config.starboard_channel}>` : 'Non configuré', inline: true },
          { name: 'Seuil', value: `${config.starboard_threshold || 3} ⭐`, inline: true },
          { name: 'Salons ignorés', value: ignoredChannels.length ? ignoredChannels.map(c => `<#${c.target_id}>`).join(', ') : 'Aucun' },
        ],
      })] });
    }
  },
};
