const { sendLog, logEmbed, COLORS, replaceVariables } = require('../utils/helpers');
const { getGuildConfig } = require('../database/database');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const config = await getGuildConfig(member.guild.id);

    await sendLog(member.guild, 'log_channel', logEmbed({
      title: '📤 Membre parti',
      color: COLORS.error,
      fields: [
        { name: 'Membre', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Avait rejoint', value: member.joinedAt ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'Inconnu', inline: true },
        { name: 'Rôles', value: member.roles.cache.filter(r => r.id !== member.guild.id).map(r => r.name).join(', ') || 'Aucun' },
      ],
      thumbnail: member.user.displayAvatarURL(),
      footer: { text: `ID: ${member.id}` },
    }));

    // Message d'au revoir
    if (config.goodbye_channel && config.goodbye_message) {
      const channel = member.guild.channels.cache.get(config.goodbye_channel);
      if (channel) {
        const msg = replaceVariables(config.goodbye_message, member, member.guild);
        await channel.send(msg).catch(() => {});
      }
    }
  },
};
