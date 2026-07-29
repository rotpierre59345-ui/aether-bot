const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

function loadCommands(client) {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFolders = fs.readdirSync(commandsPath);
  const commands = [];

  for (const folder of commandFolders) {
    const folderPath = path.join(commandsPath, folder);
    if (!fs.statSync(folderPath).isDirectory()) continue;

    const commandFiles = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));
    for (const file of commandFiles) {
      const command = require(path.join(folderPath, file));
      if (!command.data || !command.execute) {
        console.warn(`[COMMANDS] Commande ignorée (structure invalide) : ${file}`);
        continue;
      }
      client.commands.set(command.data.name, command);
      commands.push(command.data.toJSON());
      console.log(`[COMMANDS] Chargée : /${command.data.name}`);
    }
  }

  // Enregistrement des commandes slash via REST
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  client.once('ready', async () => {
    try {
      console.log(`[COMMANDS] Enregistrement de ${commands.length} commandes slash...`);
      await rest.put(
        Routes.applicationCommands(client.user.id),
        { body: commands }
      );
      console.log(`[COMMANDS] ${commands.length} commandes slash enregistrées avec succès.`);
    } catch (error) {
      console.error('[COMMANDS] Erreur lors de l\'enregistrement des commandes :', error);
    }
  });
}

module.exports = { loadCommands };
