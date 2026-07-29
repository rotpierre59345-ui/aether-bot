const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getCase, getUserCases, deleteCase } = require('../../database/database');
const { embed, errorEmbed, successEmbed, COLORS, caseTypeEmoji, formatTimestamp } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('case')
    .setDescription('Gérer les cas de modération')
    .addSubcommand(s => s.setName('view').setDescription('Voir un cas').addIntegerOption(o => o.setName('id').setDescription('Numéro du cas').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('Voir les cas d\'un membre').addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true)))
    .addSubcommand(s => s.setName('delete').setDescription('Supprimer un cas').addIntegerOption(o => o.setName('id').setDescription('Numéro du cas').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'view') {
      const caseId = interaction.options.getInteger('id');
      const c = await getCase(interaction.guild.id, caseId);
      if (!c) return interaction.reply({ embeds: [errorEmbed(`Cas #${caseId} introuvable.`)], ephemeral: true });

      const user = await interaction.client.users.fetch(c.user_id).catch(() => null);
      const mod = await interaction.client.users.fetch(c.moderator_id).catch(() => null);

      return interaction.reply({ embeds: [embed({
        color: COLORS.moderation,
        title: `${caseTypeEmoji(c.type)} Cas #${c.case_id} — ${c.type.toUpperCase()}`,
        fields: [
          { name: 'Membre', value: user ? `${user.tag} (${user.id})` : c.user_id, inline: true },
          { name: 'Modérateur', value: mod ? mod.tag : c.moderator_id, inline: true },
          { name: 'Raison', value: c.reason },
          { name: 'Date', value: formatTimestamp(c.created_at), inline: true },
        ],
        footer: { text: `Serveur: ${interaction.guild.name}` },
      })] });
    }

    if (sub === 'list') {
      const target = interaction.options.getUser('membre');
      const cases = await getUserCases(interaction.guild.id, target.id);
      if (!cases.length) return interaction.reply({ embeds: [errorEmbed(`Aucun cas trouvé pour **${target.tag}**.`)], ephemeral: true });

      const lines = cases.slice(0, 20).map(c => `**#${c.case_id}** ${caseTypeEmoji(c.type)} \`${c.type}\` — ${c.reason.slice(0, 50)}`);

      return interaction.reply({ embeds: [embed({
        color: COLORS.moderation,
        title: `📋 Cas de ${target.tag} (${cases.length} total)`,
        description: lines.join('\n'),
        thumbnail: target.displayAvatarURL(),
      })] });
    }

    if (sub === 'delete') {
      const caseId = interaction.options.getInteger('id');
      const c = await getCase(interaction.guild.id, caseId);
      if (!c) return interaction.reply({ embeds: [errorEmbed(`Cas #${caseId} introuvable.`)], ephemeral: true });

      await deleteCase(interaction.guild.id, caseId);
      return interaction.reply({ embeds: [successEmbed(`Cas #${caseId} supprimé.`)] });
    }
  },
};
