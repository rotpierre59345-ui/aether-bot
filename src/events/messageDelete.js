const { sendLog, logEmbed, COLORS } = require('../utils/helpers');

module.exports = {
  name: 'messageDelete',
  async execute(message, client) {
    if (!message.guild || message.author?.bot) return;
    if (!message.content && !message.attachments?.size) return;

    await sendLog(message.guild, 'log_channel', logEmbed({
      title: '🗑️ Message supprimé',
      color: COLORS.error,
      fields: [
        { name: 'Auteur', value: message.author ? `${message.author.tag} (${message.author.id})` : 'Inconnu', inline: true },
        { name: 'Salon', value: `<#${message.channel.id}>`, inline: true },
        { name: 'Contenu', value: message.content?.slice(0, 1024) || '*Aucun contenu textuel*' },
      ],
      footer: { text: `ID message: ${message.id}` },
    }));
  },
};
