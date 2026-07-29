const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getDb } = require('../../database/database');
const { embed, successEmbed, errorEmbed, COLORS } = require('../../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reactionrole')
    .setDescription('Gérer les reaction roles')
    .addSubcommand(s => s.setName('add').setDescription('Ajouter un reaction role')
      .addStringOption(o => o.setName('message_id').setDescription('ID du message').setRequired(true))
      .addStringOption(o => o.setName('emoji').setDescription('Emoji à utiliser').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Rôle à attribuer').setRequired(true))
      .addChannelOption(o => o.setName('salon').setDescription('Salon contenant le message').setRequired(false)))
    .addSubcommand(s => s.setName('remove').setDescription('Supprimer un reaction role')
      .addStringOption(o => o.setName('message_id').setDescription('ID du message').setRequired(true))
      .addStringOption(o => o.setName('emoji').setDescription('Emoji').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('Lister les reaction roles'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const db = getDb();

    if (sub === 'add') {
      const messageId = interaction.options.getString('message_id');
      const emoji = interaction.options.getString('emoji');
      const role = interaction.options.getRole('role');
      const channel = interaction.options.getChannel('salon') || interaction.channel;

      const msg = await channel.messages.fetch(messageId).catch(() => null);
      if (!msg) return interaction.reply({ embeds: [errorEmbed('Message introuvable dans ce salon.')], ephemeral: true });

      await msg.react(emoji).catch(() => {});

      try {
        await db.run(
          'INSERT OR REPLACE INTO reaction_roles (guild_id, channel_id, message_id, emoji, role_id) VALUES (?, ?, ?, ?, ?)',
          guildId, channel.id, messageId, emoji, role.id
        );
        return interaction.reply({ embeds: [successEmbed(`Reaction role ajouté : ${emoji} → ${role}`)] });
      } catch {
        return interaction.reply({ embeds: [errorEmbed('Ce reaction role existe déjà.')], ephemeral: true });
      }
    }

    if (sub === 'remove') {
      const messageId = interaction.options.getString('message_id');
      const emoji = interaction.options.getString('emoji');
      const result = await db.run('DELETE FROM reaction_roles WHERE guild_id = ? AND message_id = ? AND emoji = ?', guildId, messageId, emoji);
      if (!result.changes) return interaction.reply({ embeds: [errorEmbed('Reaction role introuvable.')], ephemeral: true });
      return interaction.reply({ embeds: [successEmbed('Reaction role supprimé.')] });
    }

    if (sub === 'list') {
      const rrs = await db.all('SELECT * FROM reaction_roles WHERE guild_id = ?', guildId);
      if (!rrs.length) return interaction.reply({ embeds: [errorEmbed('Aucun reaction role configuré.')], ephemeral: true });

      const lines = rrs.map(r => `${r.emoji} → <@&${r.role_id}> (Message: \`${r.message_id}\` dans <#${r.channel_id}>)`);
      return interaction.reply({ embeds: [embed({
        color: COLORS.primary,
        title: `🎭 Reaction Roles (${rrs.length})`,
        description: lines.join('\n'),
      })], ephemeral: true });
    }
  },
};
