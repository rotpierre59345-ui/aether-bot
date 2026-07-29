const { errorEmbed } = require('../utils/helpers');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Commandes slash
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(`[COMMAND ERROR] /${interaction.commandName} :`, error);
        const errMsg = { embeds: [errorEmbed('Une erreur est survenue lors de l\'exécution de cette commande.')], ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(errMsg).catch(() => {});
        } else {
          await interaction.reply(errMsg).catch(() => {});
        }
      }
    }

    // Boutons
    if (interaction.isButton()) {
      const { handleTicketButton } = require('../modules/ticketManager');
      const { handleSuggestionButton } = require('../modules/suggestionManager');
      const { handleGiveawayButton } = require('../modules/giveawayManager');

      if (interaction.customId.startsWith('ticket_')) {
        await handleTicketButton(interaction, client).catch(console.error);
      } else if (interaction.customId.startsWith('suggestion_')) {
        await handleSuggestionButton(interaction, client).catch(console.error);
      } else if (interaction.customId.startsWith('giveaway_')) {
        await handleGiveawayButton(interaction, client).catch(console.error);
      }
    }

    // Menus de sélection
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId.startsWith('ticket_select_')) {
        const { handleTicketSelect } = require('../modules/ticketManager');
        await handleTicketSelect(interaction, client).catch(console.error);
      }
    }
  },
};
