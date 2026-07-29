const { getDb } = require('../database/database');
const { processStarboard } = require('../modules/starboardManager');

async function handleReactionRole(reaction, user, add) {
  if (user.bot) return;
  if (!reaction.message.guild) return;

  const emoji = reaction.emoji.id ? `<:${reaction.emoji.name}:${reaction.emoji.id}>` : reaction.emoji.name;
  const db = getDb();
  const rr = await db.get(
    'SELECT * FROM reaction_roles WHERE guild_id = ? AND message_id = ? AND emoji = ?',
    reaction.message.guild.id, reaction.message.id, emoji
  );

  if (!rr) return;

  const guild = reaction.message.guild;
  const member = guild.members.cache.get(user.id) || await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  const role = guild.roles.cache.get(rr.role_id);
  if (!role) return;

  if (add) {
    await member.roles.add(role).catch(() => {});
  } else {
    await member.roles.remove(role).catch(() => {});
  }
}

module.exports = [
  {
    name: 'messageReactionAdd',
    async execute(reaction, user, client) {
      if (reaction.partial) {
        try { await reaction.fetch(); } catch { return; }
      }
      if (reaction.message.partial) {
        try { await reaction.message.fetch(); } catch { return; }
      }

      await handleReactionRole(reaction, user, true).catch(console.error);
      await processStarboard(reaction, user, client).catch(console.error);
    },
  },
  {
    name: 'messageReactionRemove',
    async execute(reaction, user, client) {
      if (reaction.partial) {
        try { await reaction.fetch(); } catch { return; }
      }
      if (reaction.message.partial) {
        try { await reaction.message.fetch(); } catch { return; }
      }

      await handleReactionRole(reaction, user, false).catch(console.error);
    },
  },
];
