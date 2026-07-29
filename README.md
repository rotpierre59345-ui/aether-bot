# AetherBot 🌌

**AetherBot** est un bot Discord de modération complet, inspiré des fonctionnalités de Zeppelin.gg, conçu avec une architecture propre et déployable en un clic sur Railway.

---

## ✨ Fonctionnalités

### 🛡️ Modération
- `/warn` — Avertir un membre
- `/mute` — Rendre muet un membre (via rôle Muted)
- `/timeout` — Mettre en timeout un membre
- `/kick` — Expulser un membre
- `/ban` — Bannir un membre
- `/unban` — Débannir un membre
- `/purge` — Supprimer des messages en masse
- `/case` — Consulter un cas de sanction
- `/cases` — Lister les cas d'un membre
- `/note` — Ajouter une note sur un membre
- `/notes` — Lister les notes d'un membre
- `/delcase` — Supprimer un cas

### 🤖 AutoMod
- Anti-spam (messages répétés)
- Anti-flood (trop de messages en peu de temps)
- Anti-raid (trop de membres rejoignant rapidement)
- Anti-mention abusive
- Filtre de mots personnalisable
- Anti-liens configurable
- Actions : supprimer, warn, timeout, kick, ban

### 📋 Logs
- Sanctions (warn, mute, kick, ban...)
- Messages supprimés / modifiés
- Membres rejoignant / quittant
- Changements de rôles
- Changements de salons
- Autres événements importants

### 🏷️ Tags & Commandes personnalisées
- `/tag create` — Créer un tag
- `/tag delete` — Supprimer un tag
- `/tag list` — Lister les tags
- `/tag` — Utiliser un tag (avec variables : `{user}`, `{server}`, etc.)

### 🎭 Reaction Roles
- `/reactionrole add` — Ajouter un reaction role
- `/reactionrole remove` — Supprimer un reaction role
- `/reactionrole list` — Lister les reaction roles

### 🎉 Giveaways
- `/giveaway start` — Lancer un giveaway
- `/giveaway end` — Terminer un giveaway
- `/giveaway reroll` — Relancer un tirage

### 💡 Suggestions
- `/suggest` — Soumettre une suggestion
- `/suggestion accept` — Accepter une suggestion
- `/suggestion deny` — Refuser une suggestion

### 🎫 Tickets
- `/ticket setup` — Configurer le système de tickets
- Ouverture/fermeture/transcription automatique

### 👋 Welcome / Goodbye
- Messages de bienvenue et d'au revoir personnalisables
- Variables : `{user}`, `{server}`, `{count}`

### 🎭 Autoroles
- Attribution automatique de rôles à l'arrivée

### ⭐ XP / Niveaux
- Système d'expérience par messages
- `/rank` — Voir son niveau
- `/leaderboard` — Classement du serveur
- Rôles de niveau automatiques

### 🌟 Starboard
- Surveillance des réactions ⭐
- Publication automatique dans le salon Starboard
- Seuil de réactions configurable
- Mise à jour automatique du compteur

### ⚙️ Configuration
- `/config` — Configurer toutes les fonctionnalités par serveur
- Configuration indépendante par serveur

---

## 🚀 Déploiement sur Railway

### Étape 1 : Forker / Cloner le dépôt
```bash
git clone https://github.com/VOTRE_USERNAME/aether-bot.git
cd aether-bot
```

### Étape 2 : Créer un bot Discord
1. Rendez-vous sur [Discord Developer Portal](https://discord.com/developers/applications)
2. Créez une nouvelle application
3. Allez dans **Bot** → **Add Bot**
4. Copiez le **Token**
5. Activez les **Privileged Gateway Intents** : `PRESENCE INTENT`, `SERVER MEMBERS INTENT`, `MESSAGE CONTENT INTENT`
6. Invitez le bot avec les permissions nécessaires (Administrator recommandé)

### Étape 3 : Déployer sur Railway
1. Créez un compte sur [Railway.app](https://railway.app)
2. Cliquez sur **New Project** → **Deploy from GitHub repo**
3. Sélectionnez ce dépôt
4. Dans **Variables**, ajoutez :
   ```
   DISCORD_TOKEN = votre_token_ici
   ```
5. Railway démarrera automatiquement le bot

### Déploiement local
```bash
cp .env.example .env
# Éditez .env et ajoutez votre DISCORD_TOKEN
npm install
npm start
```

---

## 📁 Structure du projet

```
aether-bot/
├── src/
│   ├── index.js              # Point d'entrée
│   ├── commands/             # Commandes slash
│   │   ├── moderation/       # Modération
│   │   ├── automod/          # AutoMod
│   │   ├── config/           # Configuration
│   │   ├── tags/             # Tags
│   │   ├── giveaway/         # Giveaways
│   │   ├── suggestion/       # Suggestions
│   │   ├── ticket/           # Tickets
│   │   ├── xp/               # XP/Niveaux
│   │   ├── starboard/        # Starboard
│   │   └── utility/          # Utilitaires
│   ├── events/               # Gestionnaires d'événements
│   ├── handlers/             # Chargeurs de commandes/événements
│   ├── database/             # Base de données SQLite
│   ├── utils/                # Utilitaires
│   └── modules/              # Modules AutoMod
├── data/                     # Fichiers de base de données
├── .env.example
├── .gitignore
├── package.json
├── railway.toml
└── README.md
```

---

## 📄 Licence

MIT — Libre d'utilisation et de modification.
