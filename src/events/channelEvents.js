const { sendLog, logEmbed, COLORS } = require('../utils/helpers');

module.exports = [
  {
    name: 'channelCreate',
    async execute(channel, client) {
      if (!channel.guild) return;
      await sendLog(channel.guild, 'log_channel', logEmbed({
        title: '📁 Salon créé',
        color: COLORS.success,
        fields: [
          { name: 'Nom', value: channel.name, inline: true },
          { name: 'Type', value: channel.type.toString(), inline: true },
          { name: 'ID', value: channel.id, inline: true },
        ],
      }));
    },
  },
  {
    name: 'channelDelete',
    async execute(channel, client) {
      if (!channel.guild) return;
      await sendLog(channel.guild, 'log_channel', logEmbed({
        title: '🗑️ Salon supprimé',
        color: COLORS.error,
        fields: [
          { name: 'Nom', value: channel.name, inline: true },
          { name: 'Type', value: channel.type.toString(), inline: true },
          { name: 'ID', value: channel.id, inline: true },
        ],
      }));
    },
  },
  {
    name: 'channelUpdate',
    async execute(oldChannel, newChannel, client) {
      if (!newChannel.guild) return;
      if (oldChannel.name === newChannel.name && oldChannel.topic === newChannel.topic) return;
      await sendLog(newChannel.guild, 'log_channel', logEmbed({
        title: '✏️ Salon modifié',
        color: COLORS.warning,
        fields: [
          { name: 'Salon', value: `<#${newChannel.id}>`, inline: true },
          ...(oldChannel.name !== newChannel.name ? [{ name: 'Nom', value: `${oldChannel.name} → ${newChannel.name}` }] : []),
          ...(oldChannel.topic !== newChannel.topic ? [{ name: 'Description', value: `${oldChannel.topic || 'Aucune'} → ${newChannel.topic || 'Aucune'}` }] : []),
        ],
      }));
    },
  },
];
