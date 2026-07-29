const { sendLog, logEmbed, COLORS, replaceVariables } = require('../utils/helpers');
const { getGuildConfig } = require('../database/database');
const { checkRaid } = require('../modules/automod');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    const config = await getGuildConfig(member.guild.id);

    // Log d'arrivée
    await sendLog(member.guild, 'log_channel', logEmbed({
      title: '📥 Membre rejoint',
      color: COLORS.success,
      fields: [
        { name: 'Membre', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Compte créé', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Membres total', value: `${member.guild.memberCount}`, inline: true },
      ],
      thumbnail: member.user.displayAvatarURL(),
      footer: { text: `ID: ${member.id}` },
    }));

    // Message de bienvenue
    if (config.welcome_channel && config.welcome_message) {
      const channel = member.guild.channels.cache.get(config.welcome_channel);
      if (channel) {
        const msg = replaceVariables(config.welcome_message, member, member.guild);
        await channel.send(msg).catch(() => {});
      }
    }

    // Autoroles
    if (config.autorole) {
      const roles = config.autorole.split(',').map(r => r.trim()).filter(Boolean);
      for (const roleId of roles) {
        const role = member.guild.roles.cache.get(roleId);
        if (role) await member.roles.add(role).catch(() => {});
      }
    }

    // Anti-raid
    await checkRaid(member, config, client);
  },
};
