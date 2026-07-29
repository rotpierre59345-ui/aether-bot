const { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getDb, getGuildConfig, setGuildConfig } = require('../../database/database');
const { successEmbed, errorEmbed } = require('../../utils/helpers');
const { buildSuggestionEmbed } = require('../../modules/suggestionManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Gérer les suggestions')
    .addSubcommand(s => s.setName('submit').setDescription('Soumettre une suggestion')
      .addStringOption(o => o.setName('suggestion').setDescription('Votre suggestion').setRequired(true)))
    .addSubcommand(s => s.setName('setup').setDescription('Configurer le salon des suggestions')
      .addChannelOption(o => o.setName('salon').setDescription('Salon des suggestions').setRequired(true)))
    .addSubcommand(s => s.setName('accept').setDescription('Accepter une suggestion')
      .addIntegerOption(o => o.setName('id').setDescription('ID de la suggestion').setRequired(true))
      .addStringOption(o => o.setName('réponse').setDescription('Réponse optionnelle').setRequired(false)))
    .addSubcommand(s => s.setName('deny').setDescription('Refuser une suggestion')
      .addIntegerOption(o => o.setName('id').setDescription('ID de la suggestion').setRequired(true))
      .addStringOption(o => o.setName('raison').setDescription('Raison du refus').setRequired(false))),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const config = await getGuildConfig(interaction.guild.id);
    const db = getDb();

    if (sub === 'submit') {
      if (!config.suggestion_channel) return interaction.reply({ embeds: [errorEmbed('Le salon des suggestions n\'est pas configuré. Utilisez `/suggest setup`.')], ephemeral: true });

      const content = interaction.options.getString('suggestion');
      const channel = interaction.guild.channels.cache.get(config.suggestion_channel);
      if (!channel) return interaction.reply({ embeds: [errorEmbed('Le salon des suggestions est introuvable.')], ephemeral: true });

      const result = await db.run(
        'INSERT INTO suggestions (guild_id, channel_id, author_id, content) VALUES (?, ?, ?, ?)',
        interaction.guild.id, channel.id, interaction.user.id, content
      );

      const suggestion = await db.get('SELECT * FROM suggestions WHERE id = ?', result.lastID);
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`suggestion_accept_${suggestion.id}`).setLabel('✅ Accepter').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`suggestion_deny_${suggestion.id}`).setLabel('❌ Refuser').setStyle(ButtonStyle.Danger),
      );

      const msg = await channel.send({ embeds: [buildSuggestionEmbed(suggestion, interaction.user)], components: [row] });
      await db.run('UPDATE suggestions SET message_id = ? WHERE id = ?', msg.id, suggestion.id);

      await msg.react('👍').catch(() => {});
      await msg.react('👎').catch(() => {});

      return interaction.reply({ embeds: [successEmbed(`💡 Votre suggestion #${suggestion.id} a été soumise dans <#${channel.id}> !`)], ephemeral: true });
    }

    if (sub === 'setup') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ embeds: [errorEmbed('Permission insuffisante.')], ephemeral: true });
      }
      const channel = interaction.options.getChannel('salon');
      await setGuildConfig(interaction.guild.id, 'suggestion_channel', channel.id);
      return interaction.reply({ embeds: [successEmbed(`Salon des suggestions défini sur <#${channel.id}>.`)] });
    }

    if (sub === 'accept' || sub === 'deny') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ embeds: [errorEmbed('Permission insuffisante.')], ephemeral: true });
      }
      const id = interaction.options.getInteger('id');
      const response = interaction.options.getString('réponse') || interaction.options.getString('raison');
      const suggestion = await db.get('SELECT * FROM suggestions WHERE id = ? AND guild_id = ?', id, interaction.guild.id);
      if (!suggestion) return interaction.reply({ embeds: [errorEmbed(`Suggestion #${id} introuvable.`)], ephemeral: true });

      const status = sub === 'accept' ? 'accepted' : 'denied';
      await db.run('UPDATE suggestions SET status = ?, response = ?, responder_id = ? WHERE id = ?', status, response, interaction.user.id, id);

      const updated = await db.get('SELECT * FROM suggestions WHERE id = ?', id);
      const author = await client.users.fetch(suggestion.author_id).catch(() => null);

      if (suggestion.message_id && suggestion.channel_id) {
        const channel = interaction.guild.channels.cache.get(suggestion.channel_id);
        if (channel) {
          const msg = await channel.messages.fetch(suggestion.message_id).catch(() => null);
          if (msg) await msg.edit({ embeds: [buildSuggestionEmbed(updated, author)], components: [] }).catch(() => {});
        }
      }

      return interaction.reply({ embeds: [successEmbed(`Suggestion #${id} ${status === 'accepted' ? 'acceptée' : 'refusée'}.`)] });
    }
  },
};
