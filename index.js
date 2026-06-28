require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder, PermissionsBitField } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildBans,
  ]
});

const PREFIX = process.env.PREFIX || '+';

// ─── Couleurs embed ───────────────────────────────────────────────────────────
const COLOR_SUCCESS = 0x2ecc71;
const COLOR_ERROR   = 0xe74c3c;
const COLOR_INFO    = 0x3498db;
const COLOR_WARN    = 0xf39c12;

function successEmbed(titre, desc) {
  return new EmbedBuilder().setColor(COLOR_SUCCESS).setTitle(`✅ ${titre}`).setDescription(desc).setTimestamp();
}
function errorEmbed(titre, desc) {
  return new EmbedBuilder().setColor(COLOR_ERROR).setTitle(`❌ ${titre}`).setDescription(desc).setTimestamp();
}
function infoEmbed(titre, desc) {
  return new EmbedBuilder().setColor(COLOR_INFO).setTitle(`ℹ️ ${titre}`).setDescription(desc).setTimestamp();
}
function warnEmbed(titre, desc) {
  return new EmbedBuilder().setColor(COLOR_WARN).setTitle(`⚠️ ${titre}`).setDescription(desc).setTimestamp();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseDuration(str) {
  const match = str.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return null;
  const val = parseInt(match[1]);
  const unit = match[2];
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * mult[unit];
}

function formatDuration(ms) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} seconde(s)`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute(s)`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} heure(s)`;
  return `${Math.floor(h / 24)} jour(s)`;
}

// ─── Commandes ────────────────────────────────────────────────────────────────
const commands = {

  // HELP
  help: {
    desc: 'Affiche toutes les commandes',
    usage: `${PREFIX}help`,
    async execute(message) {
      const embed = new EmbedBuilder()
        .setColor(COLOR_INFO)
        .setTitle('📋 Commandes de gestion')
        .setDescription(`Préfixe : \`${PREFIX}\``)
        .addFields(
          { name: '🔨 Modération', value:
            `\`${PREFIX}ban @user [raison]\` - Bannir\n` +
            `\`${PREFIX}unban <id>\` - Débannir\n` +
            `\`${PREFIX}kick @user [raison]\` - Expulser\n` +
            `\`${PREFIX}mute @user [durée] [raison]\` - Rendre muet (ex: 10m)\n` +
            `\`${PREFIX}unmute @user\` - Enlever le mute\n` +
            `\`${PREFIX}warn @user [raison]\` - Avertir\n` +
            `\`${PREFIX}clear <nombre>\` - Supprimer des messages`
          },
          { name: '🔒 Salon', value:
            `\`${PREFIX}lock [raison]\` - Verrouiller le salon\n` +
            `\`${PREFIX}unlock\` - Déverrouiller le salon\n` +
            `\`${PREFIX}slowmode <secondes>\` - Mode lent\n` +
            `\`${PREFIX}hide\` - Cacher le salon\n` +
            `\`${PREFIX}unhide\` - Révéler le salon`
          },
          { name: '🎭 Rôles', value:
            `\`${PREFIX}rank @user @role\` - Donner un rôle\n` +
            `\`${PREFIX}derank @user @role\` - Retirer un rôle`
          },
          { name: '🎤 Vocal', value:
            `\`${PREFIX}mv @user <#salon>\` - Déplacer en vocal\n` +
            `\`${PREFIX}deafen @user\` - Rendre sourd\n` +
            `\`${PREFIX}undeafen @user\` - Enlever sourdine\n` +
            `\`${PREFIX}disconnect @user\` - Déconnecter du vocal`
          },
          { name: '📊 Infos', value:
            `\`${PREFIX}userinfo [@user]\` - Infos d'un membre\n` +
            `\`${PREFIX}serverinfo\` - Infos du serveur\n` +
            `\`${PREFIX}avatar [@user]\` - Avatar d'un membre\n` +
            `\`${PREFIX}ping\` - Latence du bot`
          }
        )
        .setFooter({ text: `Bot Gestion • ${message.guild.name}` })
        .setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },

  // PING
  ping: {
    desc: 'Latence du bot',
    async execute(message) {
      const sent = await message.reply({ embeds: [infoEmbed('Ping...', '📡 Calcul en cours...')] });
      sent.edit({ embeds: [successEmbed('Pong !', `📡 Latence : **${sent.createdTimestamp - message.createdTimestamp}ms**\n💓 API : **${Math.round(client.ws.ping)}ms**`)] });
    }
  },

  // BAN
  ban: {
    desc: 'Bannir un membre',
    usage: `${PREFIX}ban @user [raison]`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de bannir.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre à bannir.')] });
      if (!target.bannable) return message.reply({ embeds: [errorEmbed('Impossible', 'Je ne peux pas bannir ce membre.')] });

      const raison = args.slice(1).join(' ') || 'Aucune raison fournie';
      await target.ban({ reason: raison });
      message.reply({ embeds: [successEmbed('Banni', `**${target.user.tag}** a été banni.\n📝 Raison : ${raison}`)] });
    }
  },

  // UNBAN
  unban: {
    desc: 'Débannir un utilisateur',
    usage: `${PREFIX}unban <id>`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de débannir.')] });

      const id = args[0];
      if (!id) return message.reply({ embeds: [errorEmbed('Erreur', 'Fournis l\'ID de l\'utilisateur à débannir.')] });

      try {
        await message.guild.members.unban(id);
        message.reply({ embeds: [successEmbed('Débanni', `L'utilisateur \`${id}\` a été débanni.`)] });
      } catch {
        message.reply({ embeds: [errorEmbed('Erreur', 'Cet utilisateur n\'est pas banni ou l\'ID est invalide.')] });
      }
    }
  },

  // KICK
  kick: {
    desc: 'Expulser un membre',
    usage: `${PREFIX}kick @user [raison]`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission d\'expulser.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre à expulser.')] });
      if (!target.kickable) return message.reply({ embeds: [errorEmbed('Impossible', 'Je ne peux pas expulser ce membre.')] });

      const raison = args.slice(1).join(' ') || 'Aucune raison fournie';
      await target.kick(raison);
      message.reply({ embeds: [successEmbed('Expulsé', `**${target.user.tag}** a été expulsé.\n📝 Raison : ${raison}`)] });
    }
  },

  // MUTE (timeout)
  mute: {
    desc: 'Rendre muet un membre',
    usage: `${PREFIX}mute @user [durée ex: 10m] [raison]`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de mute.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre à mute.')] });

      let duration = 10 * 60 * 1000; // 10 min par défaut
      let raison = 'Aucune raison fournie';
      let startIdx = 1;

      if (args[1] && parseDuration(args[1])) {
        duration = parseDuration(args[1]);
        startIdx = 2;
      }
      if (args[startIdx]) raison = args.slice(startIdx).join(' ');

      await target.timeout(duration, raison);
      message.reply({ embeds: [successEmbed('Mute', `**${target.user.tag}** a été mute pendant **${formatDuration(duration)}**.\n📝 Raison : ${raison}`)] });
    }
  },

  // UNMUTE
  unmute: {
    desc: 'Enlever le mute d\'un membre',
    usage: `${PREFIX}unmute @user`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission d\'unmute.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre à unmute.')] });

      await target.timeout(null);
      message.reply({ embeds: [successEmbed('Unmute', `**${target.user.tag}** n'est plus mute.`)] });
    }
  },

  // WARN
  warn: {
    desc: 'Avertir un membre',
    usage: `${PREFIX}warn @user [raison]`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission d\'avertir.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre à avertir.')] });

      const raison = args.slice(1).join(' ') || 'Aucune raison fournie';
      try {
        await target.send({ embeds: [warnEmbed('Avertissement', `Tu as reçu un avertissement sur **${message.guild.name}**.\n📝 Raison : ${raison}`)] });
      } catch {}
      message.reply({ embeds: [warnEmbed('Avertissement envoyé', `**${target.user.tag}** a été averti.\n📝 Raison : ${raison}`)] });
    }
  },

  // CLEAR
  clear: {
    desc: 'Supprimer des messages',
    usage: `${PREFIX}clear <nombre>`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de supprimer des messages.')] });

      const nb = parseInt(args[0]);
      if (!nb || nb < 1 || nb > 100)
        return message.reply({ embeds: [errorEmbed('Erreur', 'Indique un nombre entre 1 et 100.')] });

      await message.delete();
      const deleted = await message.channel.bulkDelete(nb, true);
      const msg = await message.channel.send({ embeds: [successEmbed('Messages supprimés', `**${deleted.size}** message(s) supprimé(s).`)] });
      setTimeout(() => msg.delete().catch(() => {}), 3000);
    }
  },

  // LOCK
  lock: {
    desc: 'Verrouiller le salon',
    usage: `${PREFIX}lock [raison]`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de verrouiller.')] });

      const raison = args.join(' ') || 'Aucune raison fournie';
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      message.reply({ embeds: [successEmbed('Salon verrouillé 🔒', `Ce salon est maintenant verrouillé.\n📝 Raison : ${raison}`)] });
    }
  },

  // UNLOCK
  unlock: {
    desc: 'Déverrouiller le salon',
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de déverrouiller.')] });

      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
      message.reply({ embeds: [successEmbed('Salon déverrouillé 🔓', 'Ce salon est maintenant déverrouillé.')] });
    }
  },

  // SLOWMODE
  slowmode: {
    desc: 'Activer le mode lent',
    usage: `${PREFIX}slowmode <secondes>`,
    async execute(message, args) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de gérer le slowmode.')] });

      const sec = parseInt(args[0]);
      if (isNaN(sec) || sec < 0 || sec > 21600)
        return message.reply({ embeds: [errorEmbed('Erreur', 'Indique un nombre de secondes entre 0 et 21600.')] });

      await message.channel.setRateLimitPerUser(sec);
      if (sec === 0)
        message.reply({ embeds: [successEmbed('Slowmode désactivé', 'Le mode lent a été désactivé.')] });
      else
        message.reply({ embeds: [successEmbed('Slowmode activé', `Mode lent : **${sec} seconde(s)** entre chaque message.`)] });
    }
  },

  // HIDE
  hide: {
    desc: 'Cacher le salon',
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de cacher ce salon.')] });

      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: false });
      message.reply({ embeds: [successEmbed('Salon caché', 'Ce salon est maintenant invisible pour les membres.')] });
    }
  },

  // UNHIDE
  unhide: {
    desc: 'Révéler le salon',
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de révéler ce salon.')] });

      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: null });
      message.reply({ embeds: [successEmbed('Salon révélé', 'Ce salon est maintenant visible pour les membres.')] });
    }
  },

  // RANK
  rank: {
    desc: 'Donner un rôle à un membre',
    usage: `${PREFIX}rank @user @role`,
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de gérer les rôles.')] });

      const target = message.mentions.members.first();
      const role = message.mentions.roles.first();
      if (!target || !role) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre et un rôle.')] });

      await target.roles.add(role);
      message.reply({ embeds: [successEmbed('Rôle ajouté', `Le rôle **${role.name}** a été donné à **${target.user.tag}**.`)] });
    }
  },

  // DERANK
  derank: {
    desc: 'Retirer un rôle à un membre',
    usage: `${PREFIX}derank @user @role`,
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de gérer les rôles.')] });

      const target = message.mentions.members.first();
      const role = message.mentions.roles.first();
      if (!target || !role) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre et un rôle.')] });

      await target.roles.remove(role);
      message.reply({ embeds: [successEmbed('Rôle retiré', `Le rôle **${role.name}** a été retiré à **${target.user.tag}**.`)] });
    }
  },

  // MV (déplacer en vocal)
  mv: {
    desc: 'Déplacer un membre en vocal',
    usage: `${PREFIX}mv @user #salon-vocal`,
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.MoveMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de déplacer des membres.')] });

      const target = message.mentions.members.first();
      const channel = message.mentions.channels.first();
      if (!target || !channel) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre et un salon vocal.')] });
      if (!target.voice.channel) return message.reply({ embeds: [errorEmbed('Erreur', 'Ce membre n\'est pas dans un salon vocal.')] });

      await target.voice.setChannel(channel);
      message.reply({ embeds: [successEmbed('Membre déplacé', `**${target.user.tag}** a été déplacé dans **${channel.name}**.`)] });
    }
  },

  // DEAFEN
  deafen: {
    desc: 'Rendre sourd un membre en vocal',
    usage: `${PREFIX}deafen @user`,
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.DeafenMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission de rendre sourd.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre.')] });
      if (!target.voice.channel) return message.reply({ embeds: [errorEmbed('Erreur', 'Ce membre n\'est pas en vocal.')] });

      await target.voice.setDeaf(true);
      message.reply({ embeds: [successEmbed('Sourdine', `**${target.user.tag}** est maintenant sourd.`)] });
    }
  },

  // UNDEAFEN
  undeafen: {
    desc: 'Enlever la sourdine',
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.DeafenMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre.')] });

      await target.voice.setDeaf(false);
      message.reply({ embeds: [successEmbed('Sourdine retirée', `**${target.user.tag}** n'est plus sourd.`)] });
    }
  },

  // DISCONNECT
  disconnect: {
    desc: 'Déconnecter un membre du vocal',
    async execute(message) {
      if (!message.member.permissions.has(PermissionsBitField.Flags.MoveMembers))
        return message.reply({ embeds: [errorEmbed('Permission refusée', 'Tu n\'as pas la permission.')] });

      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [errorEmbed('Erreur', 'Mentionne un membre.')] });
      if (!target.voice.channel) return message.reply({ embeds: [errorEmbed('Erreur', 'Ce membre n\'est pas en vocal.')] });

      await target.voice.disconnect();
      message.reply({ embeds: [successEmbed('Déconnecté', `**${target.user.tag}** a été déconnecté du vocal.`)] });
    }
  },

  // USERINFO
  userinfo: {
    desc: 'Infos d\'un membre',
    async execute(message) {
      const target = message.mentions.members.first() || message.member;
      const roles = target.roles.cache.filter(r => r.id !== message.guild.id).map(r => r.toString()).join(', ') || 'Aucun';
      const embed = new EmbedBuilder()
        .setColor(COLOR_INFO)
        .setTitle(`👤 ${target.user.tag}`)
        .setThumbnail(target.user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: 'ID', value: target.id, inline: true },
          { name: 'Surnom', value: target.nickname || 'Aucun', inline: true },
          { name: 'Compte créé', value: `<t:${Math.floor(target.user.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'A rejoint', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
          { name: 'Bot', value: target.user.bot ? 'Oui' : 'Non', inline: true },
          { name: `Rôles (${target.roles.cache.size - 1})`, value: roles.length > 1024 ? 'Trop de rôles à afficher' : roles }
        )
        .setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },

  // SERVERINFO
  serverinfo: {
    desc: 'Infos du serveur',
    async execute(message) {
      const g = message.guild;
      await g.members.fetch();
      const bots = g.members.cache.filter(m => m.user.bot).size;
      const embed = new EmbedBuilder()
        .setColor(COLOR_INFO)
        .setTitle(`🏠 ${g.name}`)
        .setThumbnail(g.iconURL({ size: 256 }))
        .addFields(
          { name: 'ID', value: g.id, inline: true },
          { name: 'Propriétaire', value: `<@${g.ownerId}>`, inline: true },
          { name: 'Créé', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Membres', value: `${g.memberCount} (${bots} bots)`, inline: true },
          { name: 'Salons', value: `${g.channels.cache.size}`, inline: true },
          { name: 'Rôles', value: `${g.roles.cache.size}`, inline: true },
          { name: 'Boosts', value: `${g.premiumSubscriptionCount} (Niveau ${g.premiumTier})`, inline: true }
        )
        .setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },

  // AVATAR
  avatar: {
    desc: 'Afficher l\'avatar d\'un membre',
    async execute(message) {
      const target = message.mentions.users.first() || message.author;
      const embed = new EmbedBuilder()
        .setColor(COLOR_INFO)
        .setTitle(`🖼️ Avatar de ${target.tag}`)
        .setImage(target.displayAvatarURL({ size: 1024 }));
      message.reply({ embeds: [embed] });
    }
  },

};

// ─── Handler ──────────────────────────────────────────────────────────────────
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  if (!commands[cmd]) return;

  // Vérification du rôle Staff
  const STAFF_ROLE = 'Staff NewFlash';
  const hasRole = message.member.roles.cache.some(r => r.name === STAFF_ROLE);
  if (!hasRole) {
    return message.reply({ embeds: [errorEmbed('Accès refusé', `Tu dois avoir le rôle **${STAFF_ROLE}** pour utiliser les commandes.`)] });
  }

  try {
    await commands[cmd].execute(message, args);
  } catch (err) {
    console.error(err);
    message.reply({ embeds: [errorEmbed('Erreur', `Une erreur est survenue : \`${err.message}\``)] });
  }
});

client.once('ready', () => {
  console.log(`✅ Bot démarré : ${client.user.tag}`);
  client.user.setActivity(`${PREFIX}help | Gestion`, { type: 3 });
});

client.login(process.env.TOKEN);
