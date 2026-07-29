const fs = require('fs');
const path = require('path');

function registerEvent(client, event) {
  if (!event.name || !event.execute) return;
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
  console.log(`[EVENTS] Chargé : ${event.name}`);
}

function loadEvents(client) {
  const eventsPath = path.join(__dirname, '..', 'events');
  const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));

  for (const file of eventFiles) {
    const exported = require(path.join(eventsPath, file));

    // Supporter les fichiers exportant un tableau d'événements
    if (Array.isArray(exported)) {
      for (const event of exported) registerEvent(client, event);
    } else {
      registerEvent(client, exported);
    }
  }
}

module.exports = { loadEvents };
