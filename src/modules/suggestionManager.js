const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb } = require('../database/database');
const { COLORS } = require('../utils/helpers');

function buildSuggestionEmbed(suggestion, author) {
  const statusColors = { pending: COLORS.warning, accepted: COLORS.success, denied: COLORS.error };
  const statusLabels = { pending: '⏳ En attente', accepted: '✅ Acceptée', denied: '❌ Refusée' };

  const embed = new EmbedBuilder()
    .setColor(statusColors[suggestion.status] || COLORS.primary)
    .setTitle(`💡 Suggestion #${suggestion.id}`)
    .setDescription(suggestion.content)
    .addFields({ name: 'Statut', value: statusLabels[suggestion.status] || suggestion.status, inline: true })
    .setTimestamp(new Date(suggestion.created_at * 1000));

  if (author) embed.setAuthor({ name: author.tag || 'Inconnu', iconURL: author.displayAvatarURL?.() || author.avatarURL?.() || undefined });
  if (suggestion.response) embed.addFields({ name: 'Réponse', value: suggestion.response });

  return embed;
}

async function handleSuggestionButton(interaction, client) {
  if (!interaction.customId.startsWith('suggestion_')) return;
  if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
    return interaction.reply({ content: 'Vous n\'avez pas la permission de gérer les suggestions.', ephemeral: true });
  }

  const [, action, idStr] = interaction.customId.split('_');
  const suggestionId = parseInt(idStr);
  const db = getDb();
  const suggestion = await db.get('SELECT * FROM suggestions WHERE id = ? AND guild_id = ?', suggestionId, interaction.guild.id);
  if (!suggestion) return interaction.reply({ content: 'Suggestion introuvable.', ephemeral: true });

  const status = action === 'accept' ? 'accepted' : 'denied';
  await db.run('UPDATE suggestions SET status = ?, responder_id = ? WHERE id = ?', status, interaction.user.id, suggestionId);

  const author = await client.users.fetch(suggestion.author_id).catch(() => null);
  const updated = await db.get('SELECT * FROM suggestions WHERE id = ?', suggestionId);

  await interaction.message.edit({
    embeds: [buildSuggestionEmbed(updated, author)],
    components: [],
  }).catch(() => {});

  return interaction.reply({ content: `Suggestion #${suggestionId} ${status === 'accepted' ? 'acceptée' : 'refusée'}.`, ephemeral: true });
}

module.exports = { buildSuggestionEmbed, handleSuggestionButton };
