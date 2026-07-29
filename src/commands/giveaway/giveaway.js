const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb } = require('../../database/database');
const { successEmbed, errorEmbed, parseDuration } = require('../../utils/helpers');
const { buildGiveawayEmbed, buildGiveawayRow, endGiveaway } = require('../../modules/giveawayManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Gérer les giveaways')
    .addSubcommand(s => s.setName('start').setDescription('Lancer un giveaway')
      .addStringOption(o => o.setName('prix').setDescription('Ce qui est mis en jeu').setRequired(true))
      .addStringOption(o => o.setName('durée').setDescription('Durée du giveaway (ex: 1h, 1d, 7d)').setRequired(true))
      .addIntegerOption(o => o.setName('gagnants').setDescription('Nombre de gagnants').setMinValue(1).setMaxValue(20).setRequired(false))
      .addChannelOption(o => o.setName('salon').setDescription('Salon pour le giveaway').setRequired(false)))
    .addSubcommand(s => s.setName('end').setDescription('Terminer un giveaway maintenant')
      .addStringOption(o => o.setName('message_id').setDescription('ID du message du giveaway').setRequired(true)))
    .addSubcommand(s => s.setName('reroll').setDescription('Relancer le tirage d\'un giveaway terminé')
      .addStringOption(o => o.setName('message_id').setDescription('ID du message du giveaway').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('Lister les giveaways actifs'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const db = getDb();

    if (sub === 'start') {
      const prize = interaction.options.getString('prix');
      const durationStr = interaction.options.getString('durée');
      const winnersCount = interaction.options.getInteger('gagnants') || 1;
      const channel = interaction.options.getChannel('salon') || interaction.channel;

      const duration = parseDuration(durationStr);
      if (!duration) return interaction.reply({ embeds: [errorEmbed('Durée invalide. Exemples : `1h`, `1d`, `7d`')], ephemeral: true });

      const endTime = Math.floor((Date.now() + duration) / 1000);

      const result = await db.run(
        'INSERT INTO giveaways (guild_id, channel_id, prize, winners_count, host_id, end_time) VALUES (?, ?, ?, ?, ?, ?)',
        interaction.guild.id, channel.id, prize, winnersCount, interaction.user.id, endTime
      );

      const giveaway = await db.get('SELECT * FROM giveaways WHERE id = ?', result.lastID);
      const msg = await channel.send({ embeds: [buildGiveawayEmbed(giveaway)], components: [buildGiveawayRow()] });

      await db.run('UPDATE giveaways SET message_id = ? WHERE id = ?', msg.id, giveaway.id);

      return interaction.reply({ embeds: [successEmbed(`🎉 Giveaway lancé dans <#${channel.id}> !`)], ephemeral: true });
    }

    if (sub === 'end') {
      const messageId = interaction.options.getString('message_id');
      const giveaway = await db.get('SELECT * FROM giveaways WHERE message_id = ? AND guild_id = ?', messageId, interaction.guild.id);
      if (!giveaway) return interaction.reply({ embeds: [errorEmbed('Giveaway introuvable.')], ephemeral: true });
      if (giveaway.ended) return interaction.reply({ embeds: [errorEmbed('Ce giveaway est déjà terminé.')], ephemeral: true });

      await endGiveaway(giveaway.id, client);
      return interaction.reply({ embeds: [successEmbed('Giveaway terminé.')], ephemeral: true });
    }

    if (sub === 'reroll') {
      const messageId = interaction.options.getString('message_id');
      const giveaway = await db.get('SELECT * FROM giveaways WHERE message_id = ? AND guild_id = ?', messageId, interaction.guild.id);
      if (!giveaway || !giveaway.ended) return interaction.reply({ embeds: [errorEmbed('Giveaway introuvable ou non terminé.')], ephemeral: true });

      const participants = JSON.parse(giveaway.participants || '[]');
      if (!participants.length) return interaction.reply({ embeds: [errorEmbed('Aucun participant.')], ephemeral: true });

      const winner = participants[Math.floor(Math.random() * participants.length)];
      await interaction.reply({ content: `🎉 Nouveau tirage ! Le gagnant est <@${winner}> pour **${giveaway.prize}** !` });
    }

    if (sub === 'list') {
      const giveaways = await db.all('SELECT * FROM giveaways WHERE guild_id = ? AND ended = 0 ORDER BY end_time ASC', interaction.guild.id);
      if (!giveaways.length) return interaction.reply({ embeds: [errorEmbed('Aucun giveaway actif.')], ephemeral: true });

      const lines = giveaways.map(g => `🎉 **${g.prize}** — se termine <t:${g.end_time}:R> — ${JSON.parse(g.participants || '[]').length} participant(s)`);
      return interaction.reply({ content: lines.join('\n'), ephemeral: true });
    }
  },
};
