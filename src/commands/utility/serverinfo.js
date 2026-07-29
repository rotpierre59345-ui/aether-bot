const { SlashCommandBuilder } = require('discord.js');
const { embed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Informations sur le serveur'),

  async execute(interaction) {
    const guild = interaction.guild;
    await guild.fetch();

    const channels = guild.channels.cache;
    const textChannels = channels.filter(c => c.type === 0).size;
    const voiceChannels = channels.filter(c => c.type === 2).size;
    const categories = channels.filter(c => c.type === 4).size;

    return interaction.reply({ embeds: [embed({
      color: COLORS.primary,
      title: `🏠 ${guild.name}`,
      thumbnail: guild.iconURL({ size: 256 }),
      fields: [
        { name: 'ID', value: guild.id, inline: true },
        { name: 'Propriétaire', value: `<@${guild.ownerId}>`, inline: true },
        { name: 'Créé le', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Membres', value: `${guild.memberCount}`, inline: true },
        { name: 'Rôles', value: `${guild.roles.cache.size}`, inline: true },
        { name: 'Emojis', value: `${guild.emojis.cache.size}`, inline: true },
        { name: 'Salons', value: `💬 ${textChannels} texte | 🔊 ${voiceChannels} vocal | 📁 ${categories} catégories`, inline: false },
        { name: 'Niveau de boost', value: `Niveau ${guild.premiumTier} (${guild.premiumSubscriptionCount} boosts)`, inline: true },
        { name: 'Vérification', value: guild.verificationLevel.toString(), inline: true },
      ],
      image: guild.bannerURL({ size: 1024 }) || undefined,
    })] });
  },
};
