const { getDb, getGuildConfig, createCase } = require('../database/database');

async function checkExpiredMutes(client) {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const expired = await db.all('SELECT * FROM active_mutes WHERE end_time IS NOT NULL AND end_time <= ?', now);

  for (const mute of expired) {
    try {
      if (!mute.guild_id.startsWith('ban_')) {
        const guild = client.guilds.cache.get(mute.guild_id);
        if (!guild) continue;

        const config = await getGuildConfig(mute.guild_id);
        const mutedRole = config.muted_role ? guild.roles.cache.get(config.muted_role) : null;
        if (!mutedRole) continue;

        const member = guild.members.cache.get(mute.user_id) || await guild.members.fetch(mute.user_id).catch(() => null);
        if (member && member.roles.cache.has(mutedRole.id)) {
          await member.roles.remove(mutedRole, 'Mute expiré automatiquement');
          await createCase(mute.guild_id, mute.user_id, client.user.id, 'unmute', 'Mute expiré automatiquement');
        }
      } else {
        const guildId = mute.guild_id.replace('ban_', '');
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;
        await guild.members.unban(mute.user_id, 'Ban temporaire expiré').catch(() => {});
        await createCase(guildId, mute.user_id, client.user.id, 'unban', 'Ban temporaire expiré automatiquement');
      }
    } catch (err) {
      console.error('[MUTE MANAGER] Erreur :', err.message);
    }
    await db.run('DELETE FROM active_mutes WHERE guild_id = ? AND user_id = ?', mute.guild_id, mute.user_id);
  }
}

module.exports = { checkExpiredMutes };
