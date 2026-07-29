const { SlashCommandBuilder } = require('discord.js');
const { getDb } = require('../../database/database');
const { embed, errorEmbed, COLORS } = require('../../utils/helpers');
const { getLevelFromXP, getXPForLevel } = require('../../modules/xpManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Voir votre niveau ou celui d\'un membre')
    .addUserOption(o => o.setName('membre').setDescription('Membre à consulter').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getUser('membre') || interaction.user;
    const db = getDb();
    const userData = await db.get('SELECT * FROM xp WHERE guild_id = ? AND user_id = ?', interaction.guild.id, target.id);

    if (!userData || userData.xp === 0) {
      return interaction.reply({ embeds: [errorEmbed(`${target.tag} n'a pas encore d'XP sur ce serveur.`)], ephemeral: true });
    }

    const level = getLevelFromXP(userData.xp);
    const currentLevelXP = (() => {
      let xp = 0;
      for (let i = 0; i < level; i++) xp += getXPForLevel(i);
      return xp;
    })();
    const nextLevelXP = getXPForLevel(level);
    const progressXP = userData.xp - currentLevelXP;
    const progressPercent = Math.floor((progressXP / nextLevelXP) * 100);

    const allUsers = await db.all('SELECT user_id, xp FROM xp WHERE guild_id = ? ORDER BY xp DESC', interaction.guild.id);
    const rank = allUsers.findIndex(u => u.user_id === target.id) + 1;

    const progressBar = '█'.repeat(Math.floor(progressPercent / 10)) + '░'.repeat(10 - Math.floor(progressPercent / 10));

    return interaction.reply({ embeds: [embed({
      color: COLORS.primary,
      title: `📊 Niveau de ${target.tag}`,
      thumbnail: target.displayAvatarURL(),
      fields: [
        { name: 'Niveau', value: `**${level}**`, inline: true },
        { name: 'XP Total', value: `**${userData.xp}**`, inline: true },
        { name: 'Rang', value: `**#${rank}**`, inline: true },
        { name: 'Messages', value: `**${userData.messages}**`, inline: true },
        { name: `Progression vers le niveau ${level + 1}`, value: `\`${progressBar}\` ${progressPercent}%\n${progressXP}/${nextLevelXP} XP` },
      ],
    })] });
  },
};
