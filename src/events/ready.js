const { ActivityType } = require('discord.js');
const { checkExpiredMutes } = require('../modules/muteManager');
const { checkExpiredGiveaways } = require('../modules/giveawayManager');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`[BOT] Connecté en tant que ${client.user.tag}`);
    console.log(`[BOT] Présent sur ${client.guilds.cache.size} serveur(s)`);

    client.user.setPresence({
      activities: [{
        name: `/help | ${client.guilds.cache.size} serveurs`,
        type: ActivityType.Watching,
      }],
      status: 'online',
    });

    // Vérification périodique des mutes expirés (toutes les 30 secondes)
    setInterval(() => checkExpiredMutes(client), 30_000);

    // Vérification périodique des giveaways expirés (toutes les 10 secondes)
    setInterval(() => checkExpiredGiveaways(client), 10_000);
  },
};
