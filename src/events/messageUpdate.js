const { sendLog, logEmbed, COLORS } = require('../utils/helpers');

module.exports = {
  name: 'messageUpdate',
  async execute(oldMessage, newMessage, client) {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;

    await sendLog(newMessage.guild, 'log_channel', logEmbed({
      title: '✏️ Message modifié',
      color: COLORS.warning,
      fields: [
        { name: 'Auteur', value: `${newMessage.author.tag} (${newMessage.author.id})`, inline: true },
        { name: 'Salon', value: `<#${newMessage.channel.id}>`, inline: true },
        { name: 'Avant', value: (oldMessage.content || '*Vide*').slice(0, 512) },
        { name: 'Après', value: (newMessage.content || '*Vide*').slice(0, 512) },
      ],
      footer: { text: `ID message: ${newMessage.id}` },
    }));
  },
};
