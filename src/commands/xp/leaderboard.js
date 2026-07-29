const { SlashCommandBuilder } = require('discord.js');
const { getDb } = require('../../database/database');
const { embed, errorEmbed, COLORS } = require('../../utils/helpers');
const { getLevelFromXP } = require('../../modules/xpManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Classement XP du serveur')
    .addIntegerOption(o => o.setName('page').setDescription('Page du classement').setMinValue(1).setRequired(false)),

  async execute(interaction) {
    const page = interaction.options.getInteger('page') || 1;
    const perPage = 10;
    const offset = (page - 1) * perPage;
    const db = getDb();

    const { count: total } = await db.get('SELECT COUNT(*) as count FROM xp WHERE guild_id = ?', interaction.guild.id);
    const users = await db.all('SELECT * FROM xp WHERE guild_id = ? ORDER BY xp DESC LIMIT ? OFFSET ?', interaction.guild.id, perPage, offset);

    if (!users.length) return interaction.reply({ embeds: [errorEmbed('Aucune donnée XP pour ce serveur.')], ephemeral: true });

    const medals = ['🥇', '🥈', '🥉'];
    const lines = await Promise.all(users.map(async (u, i) => {
      const globalRank = offset + i + 1;
      const user = await interaction.client.users.fetch(u.user_id).catch(() => null);
      const name = user ? user.tag : `Inconnu (${u.user_id})`;
      const medal = globalRank <= 3 ? medals[globalRank - 1] : `**#${globalRank}**`;
      return `${medal} ${name} — Niveau **${getLevelFromXP(u.xp)}** | **${u.xp}** XP`;
    }));

    const totalPages = Math.ceil(total / perPage);

    return interaction.reply({ embeds: [embed({
      color: COLORS.primary,
      title: `🏆 Classement XP — ${interaction.guild.name}`,
      description: lines.join('\n'),
      footer: { text: `Page ${page}/${totalPages} • ${total} membres classés` },
    })] });
  },
};
