require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const { initDatabase } = require('./database/database');

if (!process.env.DISCORD_TOKEN) {
  console.error('[FATAL] La variable DISCORD_TOKEN est manquante. Veuillez la définir dans vos variables d\'environnement.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction,
    Partials.GuildMember,
    Partials.User,
  ],
});

client.commands = new Collection();
client.cooldowns = new Collection();

async function main() {
  // Initialisation de la base de données
  await initDatabase();

  // Chargement des commandes et événements
  loadCommands(client);
  loadEvents(client);

  // Connexion au bot
  await client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error('[FATAL] Impossible de se connecter à Discord :', err.message);
    process.exit(1);
  });
}

main().catch(err => {
  console.error('[FATAL] Erreur au démarrage :', err);
  process.exit(1);
});

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('[ERROR] Promesse rejetée non gérée :', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[ERROR] Exception non capturée :', error);
});
