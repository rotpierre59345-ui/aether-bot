const { SlashCommandBuilder } = require('discord.js');
const { getDb } = require('../../database/database');
const { embed, COLORS } = require('../../utils/helpers');
const { getLevelFromXP } = require('../../modules/xpManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Informations sur un membre')
    .addUserOption(o => o.setName('membre').setDescription('Membre à consulter').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember('membre') || interaction.member;
    const user = target.user;
    const db = getDb();

    const cases = await db.all(
      'SELECT type, COUNT(*) as count FROM cases WHERE guild_id = ? AND user_id = ? GROUP BY type',
      interaction.guild.id, user.id
    );
    const xpData = await db.get('SELECT * FROM xp WHERE guild_id = ? AND user_id = ?', interaction.guild.id, user.id);

    const casesSummary = cases.length ? cases.map(c => `${c.type}: ${c.count}`).join(', ') : 'Aucun';
    const roles = target.roles.cache.filter(r => r.id !== interaction.guild.id).sort((a, b) => b.position - a.position).first(10);

    return interaction.reply({ embeds: [embed({
      color: target.displayHexColor || COLORS.primary,
      title: `👤 ${user.tag}`,
      thumbnail: user.displayAvatarURL({ size: 256 }),
      fields: [
        { name: 'ID', value: user.id, inline: true },
        { name: 'Surnom', value: target.nickname || 'Aucun', inline: true },
        { name: 'Bot', value: user.bot ? 'Oui' : 'Non', inline: true },
        { name: 'Compte créé', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'A rejoint', value: target.joinedAt ? `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>` : 'Inconnu', inline: true },
        { name: 'Niveau XP', value: xpData ? `Niv. ${getLevelFromXP(xpData.xp)} (${xpData.xp} XP)` : 'Aucun XP', inline: true },
        { name: `Rôles (${target.roles.cache.size - 1})`, value: roles.map(r => r.toString()).join(', ') || 'Aucun' },
        { name: 'Sanctions', value: casesSummary },
      ],
      footer: { text: 'AetherBot' },
    })] });
  },
};
