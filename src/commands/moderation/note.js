const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addNote, getNotes, deleteNote } = require('../../database/database');
const { embed, errorEmbed, successEmbed, COLORS, formatTimestamp } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('note')
    .setDescription('Gérer les notes sur les membres')
    .addSubcommand(s => s.setName('add').setDescription('Ajouter une note')
      .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
      .addStringOption(o => o.setName('contenu').setDescription('Contenu de la note').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('Voir les notes d\'un membre')
      .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true)))
    .addSubcommand(s => s.setName('delete').setDescription('Supprimer une note')
      .addIntegerOption(o => o.setName('id').setDescription('ID de la note').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') {
      const target = interaction.options.getUser('membre');
      const content = interaction.options.getString('contenu');
      const result = await addNote(interaction.guild.id, target.id, interaction.user.id, content);
      return interaction.reply({ embeds: [successEmbed(`📝 Note #${result.lastID} ajoutée sur **${target.tag}**.`)] });
    }

    if (sub === 'list') {
      const target = interaction.options.getUser('membre');
      const notes = await getNotes(interaction.guild.id, target.id);
      if (!notes.length) return interaction.reply({ embeds: [errorEmbed(`Aucune note pour **${target.tag}**.`)], ephemeral: true });

      const lines = notes.slice(0, 15).map(n => `**#${n.id}** — ${n.content.slice(0, 80)} *(${formatTimestamp(n.created_at)})*`);

      return interaction.reply({ embeds: [embed({
        color: COLORS.info,
        title: `📝 Notes de ${target.tag} (${notes.length} total)`,
        description: lines.join('\n'),
        thumbnail: target.displayAvatarURL(),
      })] });
    }

    if (sub === 'delete') {
      const noteId = interaction.options.getInteger('id');
      await deleteNote(noteId, interaction.guild.id);
      return interaction.reply({ embeds: [successEmbed(`Note #${noteId} supprimée.`)] });
    }
  },
};
