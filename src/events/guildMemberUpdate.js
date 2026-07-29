const { sendLog, logEmbed, COLORS } = require('../utils/helpers');

module.exports = {
  name: 'guildMemberUpdate',
  async execute(oldMember, newMember, client) {
    const addedRoles = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
    const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));

    if (!addedRoles.size && !removedRoles.size) return;

    const fields = [];
    if (addedRoles.size) fields.push({ name: '➕ Rôles ajoutés', value: addedRoles.map(r => r.toString()).join(', ') });
    if (removedRoles.size) fields.push({ name: '➖ Rôles retirés', value: removedRoles.map(r => r.toString()).join(', ') });

    await sendLog(newMember.guild, 'log_channel', logEmbed({
      title: '🎭 Changement de rôles',
      color: COLORS.info,
      fields: [
        { name: 'Membre', value: `${newMember.user.tag} (${newMember.id})`, inline: true },
        ...fields,
      ],
      footer: { text: `ID: ${newMember.id}` },
    }));
  },
};
