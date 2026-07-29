const { processMessage } = require('../modules/automod');
const { processXP } = require('../modules/xpManager');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    // AutoMod
    await processMessage(message, client).catch(console.error);

    // XP
    await processXP(message, client).catch(console.error);
  },
};
