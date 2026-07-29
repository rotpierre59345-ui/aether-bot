const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb } = require('../../database/database');
const { embed, successEmbed, errorEmbed, COLORS, replaceVariables } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tag')
    .setDescription('Gérer et utiliser les tags personnalisés')
    .addSubcommand(s => s.setName('use').setDescription('Utiliser un tag')
      .addStringOption(o => o.setName('nom').setDescription('Nom du tag').setRequired(true))
      .addUserOption(o => o.setName('mention').setDescription('Mentionner un utilisateur').setRequired(false)))
    .addSubcommand(s => s.setName('create').setDescription('Créer un tag')
      .addStringOption(o => o.setName('nom').setDescription('Nom du tag').setRequired(true))
      .addStringOption(o => o.setName('contenu').setDescription('Contenu du tag (variables: {user}, {server}, {count}, {id})').setRequired(true)))
    .addSubcommand(s => s.setName('delete').setDescription('Supprimer un tag')
      .addStringOption(o => o.setName('nom').setDescription('Nom du tag').setRequired(true)))
    .addSubcommand(s => s.setName('edit').setDescription('Modifier un tag')
      .addStringOption(o => o.setName('nom').setDescription('Nom du tag').setRequired(true))
      .addStringOption(o => o.setName('contenu').setDescription('Nouveau contenu').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('Lister tous les tags du serveur'))
    .addSubcommand(s => s.setName('info').setDescription('Informations sur un tag')
      .addStringOption(o => o.setName('nom').setDescription('Nom du tag').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const db = getDb();

    if (sub === 'use') {
      const name = interaction.options.getString('nom').toLowerCase();
      const mention = interaction.options.getUser('mention');
      const tag = await db.get('SELECT * FROM tags WHERE guild_id = ? AND name = ?', guildId, name);
      if (!tag) return interaction.reply({ embeds: [errorEmbed(`Tag \`${name}\` introuvable.`)], ephemeral: true });

      await db.run('UPDATE tags SET uses = uses + 1 WHERE id = ?', tag.id);
      const member = mention ? interaction.guild.members.cache.get(mention.id) || { id: mention.id, user: mention } : interaction.member;
      let content = replaceVariables(tag.content, member, interaction.guild);
      if (mention) content = `<@${mention.id}> ${content}`;

      return interaction.reply({ content });
    }

    if (sub === 'create') {
      const name = interaction.options.getString('nom').toLowerCase();
      const content = interaction.options.getString('contenu');
      if (name.length > 32) return interaction.reply({ embeds: [errorEmbed('Le nom du tag ne peut pas dépasser 32 caractères.')], ephemeral: true });

      try {
        await db.run('INSERT INTO tags (guild_id, name, content, creator_id) VALUES (?, ?, ?, ?)', guildId, name, content, interaction.user.id);
        return interaction.reply({ embeds: [successEmbed(`Tag \`${name}\` créé avec succès.`)] });
      } catch {
        return interaction.reply({ embeds: [errorEmbed(`Un tag nommé \`${name}\` existe déjà.`)], ephemeral: true });
      }
    }

    if (sub === 'delete') {
      const name = interaction.options.getString('nom').toLowerCase();
      const tag = await db.get('SELECT * FROM tags WHERE guild_id = ? AND name = ?', guildId, name);
      if (!tag) return interaction.reply({ embeds: [errorEmbed(`Tag \`${name}\` introuvable.`)], ephemeral: true });

      const isOwner = tag.creator_id === interaction.user.id;
      const isMod = interaction.member.permissions.has(PermissionFlagsBits.ManageMessages);
      if (!isOwner && !isMod) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez supprimer que vos propres tags.')], ephemeral: true });

      await db.run('DELETE FROM tags WHERE id = ?', tag.id);
      return interaction.reply({ embeds: [successEmbed(`Tag \`${name}\` supprimé.`)] });
    }

    if (sub === 'edit') {
      const name = interaction.options.getString('nom').toLowerCase();
      const content = interaction.options.getString('contenu');
      const tag = await db.get('SELECT * FROM tags WHERE guild_id = ? AND name = ?', guildId, name);
      if (!tag) return interaction.reply({ embeds: [errorEmbed(`Tag \`${name}\` introuvable.`)], ephemeral: true });

      const isOwner = tag.creator_id === interaction.user.id;
      const isMod = interaction.member.permissions.has(PermissionFlagsBits.ManageMessages);
      if (!isOwner && !isMod) return interaction.reply({ embeds: [errorEmbed('Vous ne pouvez modifier que vos propres tags.')], ephemeral: true });

      await db.run('UPDATE tags SET content = ? WHERE id = ?', content, tag.id);
      return interaction.reply({ embeds: [successEmbed(`Tag \`${name}\` modifié.`)] });
    }

    if (sub === 'list') {
      const tags = await db.all('SELECT name, uses FROM tags WHERE guild_id = ? ORDER BY uses DESC', guildId);
      if (!tags.length) return interaction.reply({ embeds: [errorEmbed('Aucun tag créé sur ce serveur.')], ephemeral: true });

      const lines = tags.slice(0, 25).map((t, i) => `**${i + 1}.** \`${t.name}\` — ${t.uses} utilisation(s)`);
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: `🏷️ Tags du serveur (${tags.length})`,
        description: lines.join('\n'),
      })] });
    }

    if (sub === 'info') {
      const name = interaction.options.getString('nom').toLowerCase();
      const tag = await db.get('SELECT * FROM tags WHERE guild_id = ? AND name = ?', guildId, name);
      if (!tag) return interaction.reply({ embeds: [errorEmbed(`Tag \`${name}\` introuvable.`)], ephemeral: true });

      const creator = await interaction.client.users.fetch(tag.creator_id).catch(() => null);
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: `🏷️ Tag : ${tag.name}`,
        fields: [
          { name: 'Créateur', value: creator ? creator.tag : tag.creator_id, inline: true },
          { name: 'Utilisations', value: `${tag.uses}`, inline: true },
          { name: 'Créé le', value: `<t:${tag.created_at}:F>`, inline: true },
          { name: 'Contenu', value: tag.content.slice(0, 500) },
        ],
      })] });
    }
  },
};
