const { SlashCommandBuilder } = require('discord.js');
const { embed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Afficher l\'aide d\'AetherBot'),

  async execute(interaction) {
    return interaction.reply({ embeds: [embed({
      color: COLORS.primary,
      title: '🌌 AetherBot — Aide',
      description: 'Bot de modération complet inspiré de Zeppelin.gg.\n\nVoici les catégories de commandes disponibles :',
      fields: [
        {
          name: '🛡️ Modération',
          value: '`/warn` `/mute` `/unmute` `/timeout` `/kick` `/ban` `/unban` `/purge` `/case` `/note`',
        },
        {
          name: '🤖 AutoMod',
          value: '`/automod status` `/automod toggle` `/automod action` `/automod words` `/automod links`',
        },
        {
          name: '⚙️ Configuration',
          value: '`/config view` `/config logs` `/config welcome` `/config goodbye` `/config autorole`',
        },
        {
          name: '🏷️ Tags',
          value: '`/tag use` `/tag create` `/tag delete` `/tag edit` `/tag list` `/tag info`',
        },
        {
          name: '🎭 Reaction Roles',
          value: '`/reactionrole add` `/reactionrole remove` `/reactionrole list`',
        },
        {
          name: '⏱️ Utilitaires',
          value: '`/slowmode`',
        },
        {
          name: '🎉 Giveaways',
          value: '`/giveaway start` `/giveaway end` `/giveaway reroll` `/giveaway list`',
        },
        {
          name: '💡 Suggestions',
          value: '`/suggest submit` `/suggest setup` `/suggest accept` `/suggest deny`',
        },
        {
          name: '🎫 Tickets',
          value: '`/ticket setup` `/ticket open`',
        },
        {
          name: '🎮 XP / Niveaux',
          value: '`/rank` `/leaderboard` `/xp toggle` `/xp multiplier` `/xp channel` `/xp levelrole` `/xp reset`',
        },
        {
          name: '⭐ Starboard',
          value: '`/starboard setup` `/starboard threshold` `/starboard ignore` `/starboard status`',
        },
      ],
      footer: { text: 'AetherBot • Inspiré de Zeppelin.gg' },
      thumbnail: interaction.client.user.displayAvatarURL(),
    })], ephemeral: true });
  },
};
