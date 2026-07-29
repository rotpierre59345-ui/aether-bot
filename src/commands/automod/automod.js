const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getGuildConfig, setGuildConfig } = require('../../database/database');
const { embed, successEmbed, errorEmbed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Configurer l\'AutoMod du serveur')
    .addSubcommand(s => s.setName('status').setDescription('Voir la configuration AutoMod'))
    .addSubcommand(s => s.setName('toggle')
      .setDescription('Activer/désactiver une protection')
      .addStringOption(o => o.setName('protection').setDescription('Protection à modifier').setRequired(true)
        .addChoices(
          { name: 'AutoMod global', value: 'automod_enabled' },
          { name: 'Anti-Spam', value: 'automod_anti_spam' },
          { name: 'Anti-Flood', value: 'automod_anti_flood' },
          { name: 'Anti-Raid', value: 'automod_anti_raid' },
          { name: 'Anti-Mention', value: 'automod_anti_mention' },
          { name: 'Filtre de mots', value: 'automod_word_filter' },
          { name: 'Anti-Liens', value: 'automod_anti_links' },
        ))
      .addBooleanOption(o => o.setName('actif').setDescription('Activer ou désactiver').setRequired(true)))
    .addSubcommand(s => s.setName('action')
      .setDescription('Définir l\'action pour une protection')
      .addStringOption(o => o.setName('protection').setDescription('Protection').setRequired(true)
        .addChoices(
          { name: 'Anti-Spam', value: 'automod_spam_action' },
          { name: 'Anti-Flood', value: 'automod_flood_action' },
          { name: 'Anti-Raid', value: 'automod_raid_action' },
          { name: 'Anti-Mention', value: 'automod_mention_action' },
          { name: 'Filtre de mots', value: 'automod_word_action' },
          { name: 'Anti-Liens', value: 'automod_link_action' },
        ))
      .addStringOption(o => o.setName('action').setDescription('Action à effectuer').setRequired(true)
        .addChoices(
          { name: 'Supprimer le message', value: 'delete' },
          { name: 'Warn', value: 'warn' },
          { name: 'Timeout (10 min)', value: 'timeout' },
          { name: 'Kick', value: 'kick' },
          { name: 'Ban', value: 'ban' },
        )))
    .addSubcommand(s => s.setName('words')
      .setDescription('Gérer la liste de mots interdits')
      .addStringOption(o => o.setName('action').setDescription('Ajouter ou retirer').setRequired(true)
        .addChoices({ name: 'Ajouter', value: 'add' }, { name: 'Retirer', value: 'remove' }, { name: 'Lister', value: 'list' }))
      .addStringOption(o => o.setName('mot').setDescription('Mot à ajouter/retirer').setRequired(false)))
    .addSubcommand(s => s.setName('links')
      .setDescription('Gérer les liens autorisés')
      .addStringOption(o => o.setName('action').setDescription('Ajouter ou retirer').setRequired(true)
        .addChoices({ name: 'Ajouter', value: 'add' }, { name: 'Retirer', value: 'remove' }, { name: 'Lister', value: 'list' }))
      .addStringOption(o => o.setName('domaine').setDescription('Domaine à ajouter/retirer (ex: discord.com)').setRequired(false)))
    .addSubcommand(s => s.setName('mention_limit')
      .setDescription('Définir le nombre maximum de mentions')
      .addIntegerOption(o => o.setName('limite').setDescription('Nombre max de mentions (1-20)').setMinValue(1).setMaxValue(20).setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const config = await getGuildConfig(interaction.guild.id);

    if (sub === 'status') {
      const bool = v => v ? '✅ Activé' : '❌ Désactivé';
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: '🤖 Configuration AutoMod',
        fields: [
          { name: 'AutoMod Global', value: bool(config.automod_enabled), inline: true },
          { name: 'Anti-Spam', value: `${bool(config.automod_anti_spam)} → \`${config.automod_spam_action}\``, inline: true },
          { name: 'Anti-Flood', value: `${bool(config.automod_anti_flood)} → \`${config.automod_flood_action}\``, inline: true },
          { name: 'Anti-Raid', value: `${bool(config.automod_anti_raid)} → \`${config.automod_raid_action}\``, inline: true },
          { name: 'Anti-Mention', value: `${bool(config.automod_anti_mention)} (max: ${config.automod_mention_limit}) → \`${config.automod_mention_action}\``, inline: true },
          { name: 'Filtre de mots', value: `${bool(config.automod_word_filter)} (${(config.automod_word_list || []).length} mots) → \`${config.automod_word_action}\``, inline: true },
          { name: 'Anti-Liens', value: `${bool(config.automod_anti_links)} (${(config.automod_allowed_links || []).length} autorisés) → \`${config.automod_link_action}\``, inline: true },
        ],
      })] });
    }

    if (sub === 'toggle') {
      const protection = interaction.options.getString('protection');
      const active = interaction.options.getBoolean('actif');
      await setGuildConfig(interaction.guild.id, protection, active ? 1 : 0);
      return interaction.reply({ embeds: [successEmbed(`Protection **${protection}** ${active ? 'activée' : 'désactivée'}.`)] });
    }

    if (sub === 'action') {
      const protection = interaction.options.getString('protection');
      const action = interaction.options.getString('action');
      await setGuildConfig(interaction.guild.id, protection, action);
      return interaction.reply({ embeds: [successEmbed(`Action pour **${protection}** définie sur \`${action}\`.`)] });
    }

    if (sub === 'words') {
      const action = interaction.options.getString('action');
      const word = interaction.options.getString('mot');
      const words = Array.isArray(config.automod_word_list) ? [...config.automod_word_list] : [];

      if (action === 'list') {
        return interaction.reply({ embeds: [embed({
          color: COLORS.info,
          title: '🚫 Mots interdits',
          description: words.length ? words.map(w => `\`${w}\``).join(', ') : 'Aucun mot interdit configuré.',
        })], ephemeral: true });
      }
      if (!word) return interaction.reply({ embeds: [errorEmbed('Veuillez spécifier un mot.')], ephemeral: true });
      if (action === 'add') {
        if (!words.includes(word.toLowerCase())) words.push(word.toLowerCase());
        await setGuildConfig(interaction.guild.id, 'automod_word_list', words);
        return interaction.reply({ embeds: [successEmbed(`Mot \`${word}\` ajouté à la liste.`)] });
      }
      if (action === 'remove') {
        const idx = words.indexOf(word.toLowerCase());
        if (idx === -1) return interaction.reply({ embeds: [errorEmbed('Ce mot n\'est pas dans la liste.')], ephemeral: true });
        words.splice(idx, 1);
        await setGuildConfig(interaction.guild.id, 'automod_word_list', words);
        return interaction.reply({ embeds: [successEmbed(`Mot \`${word}\` retiré de la liste.`)] });
      }
    }

    if (sub === 'links') {
      const action = interaction.options.getString('action');
      const domain = interaction.options.getString('domaine');
      const links = Array.isArray(config.automod_allowed_links) ? [...config.automod_allowed_links] : [];

      if (action === 'list') {
        return interaction.reply({ embeds: [embed({
          color: COLORS.info,
          title: '🔗 Liens autorisés',
          description: links.length ? links.map(l => `\`${l}\``).join(', ') : 'Aucun lien autorisé (tous bloqués si anti-liens activé).',
        })], ephemeral: true });
      }
      if (!domain) return interaction.reply({ embeds: [errorEmbed('Veuillez spécifier un domaine.')], ephemeral: true });
      if (action === 'add') {
        if (!links.includes(domain)) links.push(domain);
        await setGuildConfig(interaction.guild.id, 'automod_allowed_links', links);
        return interaction.reply({ embeds: [successEmbed(`Domaine \`${domain}\` ajouté aux liens autorisés.`)] });
      }
      if (action === 'remove') {
        const idx = links.indexOf(domain);
        if (idx === -1) return interaction.reply({ embeds: [errorEmbed('Ce domaine n\'est pas dans la liste.')], ephemeral: true });
        links.splice(idx, 1);
        await setGuildConfig(interaction.guild.id, 'automod_allowed_links', links);
        return interaction.reply({ embeds: [successEmbed(`Domaine \`${domain}\` retiré des liens autorisés.`)] });
      }
    }

    if (sub === 'mention_limit') {
      const limit = interaction.options.getInteger('limite');
      await setGuildConfig(interaction.guild.id, 'automod_mention_limit', limit);
      return interaction.reply({ embeds: [successEmbed(`Limite de mentions définie à **${limit}**.`)] });
    }
  },
};
