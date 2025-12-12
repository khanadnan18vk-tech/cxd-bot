// PART 1 — CORE SETUP + PING (minimal)
const { Client, GatewayIntentBits, Partials } = require("discord.js");

const bot = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel]
});

bot.commands = new Map();
const PREFIX = "!";
const OWNER_ID = "1168589804083097754"; // your ID, keep as-is

bot.on("ready", () => {
  console.log(`BOT ONLINE AS: ${bot.user.tag}`);
  bot.user.setActivity("Created by Khan Adnan | Cross X Dead");
});

bot.on("messageCreate", async (msg) => {
  if (msg.author.bot) return;
  if (!msg.content.startsWith(PREFIX)) return;

  const args = msg.content.slice(PREFIX.length).trim().split(/ +/g);
  const cmd = args.shift().toLowerCase();

  if (bot.commands.has(cmd)) {
    try {
      bot.commands.get(cmd)(bot, msg, args);
    } catch (err) {
      console.log("Command error:", err);
      msg.reply("Error in command.");
    }
  }
});

// Basic commands
bot.commands.set("ping", (_, msg) => msg.reply("Pong 🏓"));

// Auto cmds (simple)
bot.commands.set("cmds", (bot, msg) => {
  let list = "**Available Commands:**\n\n";
  for (const [cmdName] of bot.commands) list += `• !${cmdName}\n`;
  msg.reply(list);
});

// LOGIN — replace YOUR_BOT_TOKEN_HERE locally with your reset token
bot.login("MTQ0ODczOTAyOTU1MzExOTMwMw.GjTxDo.O-24CnNQjgJW8LiLKfhKL8U8ZtyAstz18DKQkE");

// ===========================
// PART 2 — MODERATION SYSTEM
// ===========================

const { PermissionsBitField } = require("discord.js");

// Warn storage
const warns = {};

function saveWarn(id, reason) {
  if (!warns[id]) warns[id] = [];
  warns[id].push({ reason, date: Date.now() });
}

// BAN
bot.commands.set("ban", async (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.BanMembers))
    return msg.reply("You don't have permission.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention someone.");

  const reason = args.slice(1).join(" ") || "No reason";
  user.ban({ reason })
    .then(() => msg.channel.send(`${user.user.tag} banned.`))
    .catch(() => msg.reply("Cannot ban user."));
});

// KICK
bot.commands.set("kick", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.KickMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention someone.");

  const reason = args.slice(1).join(" ") || "No reason";
  user.kick(reason)
    .then(() => msg.channel.send(`${user.user.tag} kicked.`))
    .catch(() => msg.reply("Cannot kick user."));
});

// WARN
bot.commands.set("warn", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.users.first();
  if (!user) return msg.reply("Mention someone.");

  const reason = args.slice(1).join(" ") || "No reason";
  saveWarn(user.id, reason);

  msg.channel.send(`${user.tag} warned. Reason: ${reason}`);
});

// WARNINGS
bot.commands.set("warnings", (bot, msg) => {
  const user = msg.mentions.users.first();
  if (!user) return msg.reply("Mention someone.");

  const wlist = warns[user.id] || [];
  if (wlist.length === 0) return msg.reply("No warnings.");

  let txt = wlist
    .map((w, i) => `${i + 1}. ${w.reason} — <t:${Math.floor(w.date/1000)}:R>`)
    .join("\n");

  msg.reply(`Warnings for **${user.tag}**:\n${txt}`);
});

// REMOVE ONE WARNING
bot.commands.set("removewarn", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.users.first();
  if (!user) return msg.reply("Mention user.");

  const number = parseInt(args[1]);
  if (!number) return msg.reply("Example: !removewarn @user 1");

  const wlist = warns[user.id] || [];
  if (number < 1 || number > wlist.length)
    return msg.reply("Invalid warning number.");

  wlist.splice(number - 1, 1);
  msg.reply(`Removed warning #${number} from **${user.tag}**.`);
});

// CLEAR ALL WARNINGS
bot.commands.set("clearwarns", (bot, msg) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.users.first();
  if (!user) return msg.reply("Mention user.");

  delete warns[user.id];
  msg.reply(`All warnings cleared for **${user.tag}**.`);
});

// MUTE
bot.commands.set("mute", async (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention user.");

  const seconds = parseInt(args[1]);
  if (!seconds) return msg.reply("Example: !mute @user 60");

  await user.timeout(seconds * 1000).catch(() => msg.reply("Cannot mute."));
  msg.channel.send(`${user.user.tag} muted for ${seconds}s.`);
});

// UNMUTE
bot.commands.set("unmute", async (bot, msg) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("No permission.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention user.");

  await user.timeout(null).catch(() => msg.reply("Cannot unmute."));
  msg.channel.send(`${user.user.tag} unmuted.`);
});

// CLEAR MESSAGES
bot.commands.set("clear", async (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
    return msg.reply("No permission.");

  const amount = parseInt(args[0]);
  if (!amount) return msg.reply("Example: !clear 20");

  msg.channel.bulkDelete(amount, true)
    .then(() => msg.channel.send(`Deleted ${amount} messages.`))
    .then(m => setTimeout(() => m.delete(), 2000));
});


// ======================================
// PART 3 — TICKETS (create / close / transcript simple)
// ======================================

bot.commands.set("ticket", async (bot, msg) => {
  const guild = msg.guild;
  if (!guild) return msg.reply("This command works in servers only.");

  // prevent duplicate ticket for same user
  const existing = guild.channels.cache.find(ch => ch.name === `ticket-${msg.author.id}`);
  if (existing) return msg.reply(`You already have a ticket: ${existing}`);

  // find or create Tickets category (type 4 used earlier)
  let ticketCat = guild.channels.cache.find(c => c.name === "Tickets" && c.type === 4);
  if (!ticketCat) {
    ticketCat = await guild.channels.create({ name: "Tickets", type: 4 }).catch(() => null);
  }

  // find staff role (common names)
  const staffRole = guild.roles.cache.find(r => ["Staff", "Moderator", "Admin", "Head Admin"].includes(r.name));

  // create private ticket channel
  const perms = [
    { id: guild.roles.everyone.id, deny: ["ViewChannel"] },
    { id: msg.author.id, allow: ["ViewChannel","SendMessages","ReadMessageHistory"] }
  ];
  if (staffRole) perms.push({ id: staffRole.id, allow: ["ViewChannel","SendMessages","ReadMessageHistory"] });

  const channel = await guild.channels.create({
    name: `ticket-${msg.author.id}`,
    type: 0,
    parent: ticketCat ? ticketCat.id : null,
    permissionOverwrites: perms
  }).catch(e => null);

  if (!channel) return msg.reply("Failed to create ticket. Check permissions.");
  channel.send(`🎫 Ticket opened by ${msg.author}\nDescribe your issue. Staff will assist soon.\nUse **!close** to close this ticket.`);
  msg.reply(`Your ticket has been created: ${channel}`);
});

bot.commands.set("close", async (bot, msg) => {
  if (!msg.channel || !msg.channel.name.startsWith("ticket-"))
    return msg.reply("This command works only inside a ticket channel.");

  // optional: require staff or ticket owner to close
  const ownerId = msg.channel.name.split("ticket-")[1];
  if (msg.author.id !== ownerId && !msg.member.permissions.has("ManageGuild") && !msg.member.permissions.has("ManageChannels")) {
    return msg.reply("Only the ticket owner or staff can close this ticket.");
  }

  msg.channel.send("Closing ticket in 3 seconds...").catch(() => {});
  setTimeout(() => {
    msg.channel.delete().catch(() => {});
  }, 3000);
});


// ======================================
// PART 4 — ARK SAVE SYSTEM (upload / list / staff view)
// ======================================

// In-memory storage for saves (will reset if bot restarts)
const arkSaves = {}; 
// Format: arkSaves[userId] = [{ filename, url, time }, ...]

// !saveupload — attach an ARK save file with the command
bot.commands.set("saveupload", (bot, msg) => {
  if (!msg.attachments || msg.attachments.size === 0)
    return msg.reply("Attach your ARK save file with the command. Example: !saveupload (attach file)");

  const file = msg.attachments.first();
  const name = file.name?.toLowerCase() || "";

  // basic file validation
  if (!name.endsWith(".arkprofile") && !name.endsWith(".arkdata") && !name.endsWith(".bak") && !name.endsWith(".zip")) {
    return msg.reply("That doesn't look like a valid ARK save file. Allowed: .arkprofile .arkdata .bak .zip");
  }

  if (!arkSaves[msg.author.id]) arkSaves[msg.author.id] = [];
  arkSaves[msg.author.id].push({
    filename: file.name,
    url: file.url,
    time: Date.now()
  });

  msg.reply(`✅ Your save **${file.name}** has been stored.`);
});

// !mysaves — list your saves
bot.commands.set("mysaves", (bot, msg) => {
  const saves = arkSaves[msg.author.id] || [];
  if (saves.length === 0) return msg.reply("You have no saved files stored.");

  const list = saves
    .map((s, i) => `${i + 1}. ${s.filename} — ${s.url}`)
    .join("\n");

  msg.reply(`📂 Your ARK Saves:\n${list}`);
});

// !getsaves @user — staff only: view other user's saves
bot.commands.set("getsaves", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
    return msg.reply("Only staff can view other users' saves.");

  const user = msg.mentions.users.first();
  if (!user) return msg.reply("Mention a user. Example: !getsaves @player");

  const saves = arkSaves[user.id] || [];
  if (saves.length === 0) return msg.reply("No saves found for that user.");

  const list = saves
    .map((s, i) => `${i + 1}. ${s.filename} — ${s.url}`)
    .join("\n");

  msg.reply(`📂 ARK Saves for **${user.tag}**:\n${list}`);
});


// ======================================
// PART 5 — ARK TOOLS (Basic + Advanced)
// ======================================

// Simple dino base stats (you can expand later)
const baseDinoHP = {
  rex: 1100,
  spino: 900,
  raptor: 200,
  giga: 8000,
  trike: 450,
  therizino: 780
};

const baseDinoDMG = {
  rex: 62,
  spino: 55,
  raptor: 12,
  giga: 400,
  trike: 22,
  therizino: 45
};

// !tame <dino>
bot.commands.set("tame", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  if (!dino) return msg.reply("Usage: !tame <dino>");

  msg.reply(`Taming info for **${dino}** is not added yet, Buddy. We can add detailed values later.`);
});

// !stats <dino>
bot.commands.set("stats", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  if (!dino) return msg.reply("Usage: !stats <dino>");

  const hp = baseDinoHP[dino];
  const dmg = baseDinoDMG[dino];

  if (!hp || !dmg) return msg.reply("I don't have stats for that dino yet.");

  msg.reply(`📊 **${dino.toUpperCase()} Stats (Base)**\nHP: ${hp}\nDamage: ${dmg}`);
});

// !dinohp <dino> <level>
bot.commands.set("dinohp", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  const level = parseInt(args[1]);

  if (!dino || !level) return msg.reply("Usage: !dinohp <dino> <level>");

  const base = baseDinoHP[dino];
  if (!base) return msg.reply("No HP data for that dino yet.");

  const hp = base + (level - 1) * (base * 0.1); // 10% per level
  msg.reply(`❤️ **${dino.toUpperCase()} HP at Level ${level}:** ${Math.floor(hp)}`);
});

// !dinodmg <dino> <level>
bot.commands.set("dinodmg", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  const level = parseInt(args[1]);

  if (!dino || !level) return msg.reply("Usage: !dinodmg <dino> <level>");

  const base = baseDinoDMG[dino];
  if (!base) return msg.reply("No damage data for that dino yet.");

  const dmg = base + (level - 1) * (base * 0.05); // 5% per level
  msg.reply(`🗡️ **${dino.toUpperCase()} Damage at Level ${level}:** ${Math.floor(dmg)}`);
});

// !arkhelp
bot.commands.set("arkhelp", (bot, msg) => {
  msg.reply(
    "**ARK Tools Commands:**\n" +
    "`!tame <dino>` - Basic taming info\n" +
    "`!stats <dino>` - Base stats\n" +
    "`!dinohp <dino> <level>` - HP calculator\n" +
    "`!dinodmg <dino> <level>` - Damage calculator\n" +
    "`!arkhelp` - Show ARK help"
  );
});


// ======================================
// PART 6 — MARKET SYSTEM (anti-scam + middleman + reports)
// ======================================

// !marketrules — show market rules
bot.commands.set("marketrules", (bot, msg) => {
  msg.reply(
    "**ARK Market Rules:**\n" +
    "1. No scamming.\n" +
    "2. Use screenshots as proof.\n" +
    "3. Use a trusted middleman for high value trades.\n" +
    "4. Do not spam trade offers.\n" +
    "5. Follow server rules."
  );
});

// !tradeformat — gives a proper trade post format
bot.commands.set("tradeformat", (bot, msg) => {
  msg.reply(
    "**Trade Post Format:**\n" +
    "**Item/Dino:**\n" +
    "**Level:**\n" +
    "**Stats/Health:**\n" +
    "**Server/Map:**\n" +
    "**Price:**\n" +
    "**Proof (screenshot):**"
  );
});

// !middleman — request a middleman (alerts staff-chat if exists)
bot.commands.set("middleman", (bot, msg) => {
  const staffCh = msg.guild.channels.cache.find(c => c.name === "staff-chat" || c.name === "mod-chat");
  const staffRole = msg.guild.roles.cache.find(r => ["Moderator","Admin","Staff"].includes(r.name));
  if (staffCh) {
    staffCh.send(`🔔 Middleman request by ${msg.author.tag} in ${msg.channel} — please respond.`);
  }
  if (staffRole) msg.reply(`Middleman requested — ${staffRole} notified.`);
  else msg.reply("Middleman requested — staff will be notified (if any).");
});

// !scamreport @user reason
bot.commands.set("scamreport", (bot, msg, args) => {
  const accused = msg.mentions.users.first();
  if (!accused) return msg.reply("Mention the user you want to report. Example: !scamreport @user reason");

  const reason = args.slice(1).join(" ") || "No reason provided";
  const reportCh = msg.guild.channels.cache.find(c => c.name === "report-issues" || c.name === "reports");
  const text =
    `⚠️ **SCAM REPORT**\nReporter: ${msg.author.tag}\nAccused: ${accused.tag}\nChannel: ${msg.channel}\nReason: ${reason}\nTime: <t:${Math.floor(Date.now()/1000)}:F>`;

  if (reportCh) {
    reportCh.send(text);
    msg.reply("Your scam report has been submitted to staff.");
  } else {
    // fallback: send to current channel but ping staff role if exists
    const staffRole = msg.guild.roles.cache.find(r => ["Moderator","Admin","Staff"].includes(r.name));
    if (staffRole) msg.channel.send(`${staffRole} — ${text}`);
    msg.reply("Report posted in this channel (no report channel found).");
  }
});



// ======================================
// PART 7 — ANTI-SPAM / ANTI-LINK / ANTI-NSFW
// ======================================

// Simple spam tracking
const recentMessages = {};
const SPAM_LIMIT = 5;      // messages
const SPAM_WINDOW = 4000;  // ms window for counting messages

// Banned words (simple list — add more if needed)
const nsfwWords = ["porn", "sex", "xnxx", "xvideos", "hentai", "xxx"];

// Link pattern
const linkRegex = /(https?:\/\/[^\s]+)/i;

bot.on("messageCreate", async (msg) => {
  if (msg.author.bot) return;

  // -------------------------
  // ANTI-LINK: delete links from non-staff
  // -------------------------
  if (linkRegex.test(msg.content)) {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
        await msg.delete().catch(() => {});
        const warnMsg = await msg.channel.send(`${msg.author}, links are not allowed here.`);
        setTimeout(() => warnMsg.delete().catch(() => {}), 3000);
        return;
      }
    } catch {}
  }

  // -------------------------
  // ANTI-NSFW: simple word block
  // -------------------------
  const lower = msg.content.toLowerCase();
  if (nsfwWords.some(w => lower.includes(w))) {
    await msg.delete().catch(() => {});
    const reply = await msg.channel.send(`${msg.author}, NSFW content is not allowed.`);
    setTimeout(() => reply.delete().catch(() => {}), 3000);
    return;
  }

  // -------------------------
  // ANTI-SPAM: flood detection
  // -------------------------
  try {
    const uid = msg.author.id;
    const now = Date.now();

    if (!recentMessages[uid]) recentMessages[uid] = [];
    // push timestamp and remove old
    recentMessages[uid].push(now);
    recentMessages[uid] = recentMessages[uid].filter(t => now - t <= SPAM_WINDOW);

    if (recentMessages[uid].length >= SPAM_LIMIT) {
      // action: delete message and timeout user briefly
      await msg.delete().catch(() => {});
      recentMessages[uid] = []; // reset counter

      try {
        await msg.member.timeout(10_000); // 10 seconds
        const m = await msg.channel.send(`${msg.author}, stop spamming — you have been timed out.`);
        setTimeout(() => m.delete().catch(() => {}), 4000);
      } catch {
        // if timeout fails, fallback warn
        const m = await msg.channel.send(`${msg.author}, stop spamming.`);
        setTimeout(() => m.delete().catch(() => {}), 4000);
      }
      return;
    }
  } catch (e) {
    // swallow errors so bot keeps running
    console.log("Anti-spam error:", e);
  }
});



// ======================================
// PART 8 — REACTION ROLES + AUTO ROLE
// ======================================

// Store reaction role bindings in memory
// Format: reactionRoles[messageId] = { emoji: roleId }
const reactionRoles = {};

// !createrolemsg <text> — creates a message for reaction roles
bot.commands.set("createrolemsg", async (bot, msg, args) => {
  const text = args.join(" ");
  if (!text) return msg.reply("Usage: !createrolemsg <text>");

  const sent = await msg.channel.send(text);
  msg.reply(`Reaction role message created. Message ID: **${sent.id}**`);
});

// !addrr <emoji> <role>
// Example: !addrr 😀 @Gamer
bot.commands.set("addrr", async (bot, msg, args) => {
  const emoji = args[0];
  const roleMention = msg.mentions.roles.first();

  if (!emoji || !roleMention)
    return msg.reply("Usage: !addrr <emoji> <role>");

  // find a message ABOVE the command (reaction role msg)
  const messages = await msg.channel.messages.fetch({ limit: 2 });
  const target = messages.last(); // the message BEFORE this command

  if (!target) return msg.reply("Could not find a target message.");

  // save binding
  if (!reactionRoles[target.id]) reactionRoles[target.id] = {};
  reactionRoles[target.id][emoji] = roleMention.id;

  // react on message
  await target.react(emoji).catch(() => msg.reply("Failed to react."));

  msg.reply(`Added reaction role:\nEmoji: ${emoji}\nRole: ${roleMention.name}\nMessage ID: ${target.id}`);
});

// When user reacts → give role
bot.on("messageReactionAdd", async (reaction, user) => {
  if (user.bot) return;

  const msgId = reaction.message.id;
  const emoji = reaction.emoji.name;

  if (!reactionRoles[msgId]) return;
  if (!reactionRoles[msgId][emoji]) return;

  const roleId = reactionRoles[msgId][emoji];
  const guild = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  member.roles.add(roleId).catch(() => {});
});

// When user removes reaction → remove role
bot.on("messageReactionRemove", async (reaction, user) => {
  if (user.bot) return;

  const msgId = reaction.message.id;
  const emoji = reaction.emoji.name;

  if (!reactionRoles[msgId]) return;
  if (!reactionRoles[msgId][emoji]) return;

  const roleId = reactionRoles[msgId][emoji];
  const guild = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  member.roles.remove(roleId).catch(() => {});
});

// Optional: Auto role on join
// Change "Member" to what you want as default
bot.on("guildMemberAdd", (member) => {
  const defaultRole = member.guild.roles.cache.find(r => r.name === "Member");
  if (defaultRole) member.roles.add(defaultRole).catch(() => {});
});


// ======================================
// PART 9 — UTILITIES PACK (avatar / userinfo / serverinfo / roleinfo)
// ======================================

// !avatar @user
bot.commands.set("avatar", (bot, msg) => {
  const user = msg.mentions.users.first() || msg.author;
  // show a big image URL so users can open/download
  msg.reply(user.displayAvatarURL({ size: 1024, dynamic: true }));
});

// !userinfo @user
bot.commands.set("userinfo", (bot, msg) => {
  const user = msg.mentions.users.first() || msg.author;
  const member = msg.guild ? msg.guild.members.cache.get(user.id) : null;

  const info =
    `**User Info:**\n` +
    `Username: ${user.tag}\n` +
    `ID: ${user.id}\n` +
    `Created: ${user.createdAt.toDateString()}\n` +
    `Bot: ${user.bot ? "Yes" : "No"}\n` +
    `${member ? `Joined Server: ${member.joinedAt ? member.joinedAt.toDateString() : "Unknown"}\nRoles: ${member.roles.cache.map(r => r.name).filter(n => n !== "@everyone").join(", ") || "None"}\n` : ""}`;

  msg.reply(info);
});

// !serverinfo
bot.commands.set("serverinfo", (bot, msg) => {
  if (!msg.guild) return msg.reply("This command only works in a server.");

  const guild = msg.guild;
  const info =
    `**Server Info:**\n` +
    `Name: ${guild.name}\n` +
    `ID: ${guild.id}\n` +
    `Owner: <@${guild.ownerId}>\n` +
    `Members: ${guild.memberCount}\n` +
    `Roles: ${guild.roles.cache.size}\n` +
    `Channels: ${guild.channels.cache.size}\n` +
    `Created: ${guild.createdAt.toDateString()}`;

  msg.reply(info);
});

// !roleinfo <role name or @role>
bot.commands.set("roleinfo", (bot, msg, args) => {
  if (!msg.guild) return msg.reply("This command only works in a server.");
  if (!args.length) return msg.reply("Usage: !roleinfo <role name or mention>");

  // try mention first
  let role = msg.mentions.roles.first();
  if (!role) {
    const name = args.join(" ").toLowerCase();
    role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === name);
  }

  if (!role) return msg.reply("Role not found.");

  const info =
    `**Role Info:**\n` +
    `Name: ${role.name}\n` +
    `ID: ${role.id}\n` +
    `Color: ${role.hexColor}\n` +
    `Mentionable: ${role.mentionable ? "Yes" : "No"}\n` +
    `Members: ${role.members.size}\n` +
    `Created: ${role.createdAt.toDateString()}`;

  msg.reply(info);
});


// ======================================
// PART 10 — LOGGING SYSTEM (join / leave / delete / edit / ban)
// ======================================

function getLogChannel(guild) {
  return guild.channels.cache.find(c => c.name === "mod-log" || c.name === "logs" || c.name === "moderation-log");
}

// Member join
bot.on("guildMemberAdd", member => {
  const log = getLogChannel(member.guild);
  if (!log) return;
  log.send(`🟢 **JOIN:** ${member.user.tag} (${member.id}) joined the server.`);
});

// Member leave
bot.on("guildMemberRemove", member => {
  const log = getLogChannel(member.guild);
  if (!log) return;
  log.send(`🔴 **LEAVE:** ${member.user.tag} (${member.id}) left the server.`);
});

// Message deleted
bot.on("messageDelete", msg => {
  if (!msg.guild || !msg.author) return;
  const log = getLogChannel(msg.guild);
  if (!log) return;

  const content = msg.content ? msg.content : "[embed/attachment or empty]";
  log.send(
    `🗑️ **MESSAGE DELETED**\n` +
    `Author: ${msg.author.tag} (${msg.author.id})\n` +
    `Channel: ${msg.channel}\n` +
    `Content: ${content}`
  );
});

// Message edited
bot.on("messageUpdate", (oldMsg, newMsg) => {
  if (!oldMsg.guild || oldMsg.author?.bot) return;
  const log = getLogChannel(oldMsg.guild);
  if (!log) return;
  if (oldMsg.content === newMsg.content) return; // embed/thumb change only

  log.send(
    `✏️ **MESSAGE EDITED**\n` +
    `Author: ${oldMsg.author.tag} (${oldMsg.author.id})\n` +
    `Channel: ${oldMsg.channel}\n` +
    `Before: ${oldMsg.content || "[empty]"}\n` +
    `After: ${newMsg.content || "[empty]"}`
  );
});

// Ban add (when a user is banned)
bot.on("guildBanAdd", (guild, user) => {
  const log = getLogChannel(guild);
  if (!log) return;
  log.send(`🔨 **BAN:** ${user.tag} (${user.id}) was banned.`);
});


// ======================================
// PART 11 — UPTIME + BOTINFO + OWNER COMMANDS
// ======================================

// Track bot start time
const botStart = Date.now();

// !uptime
bot.commands.set("uptime", (bot, msg) => {
  const totalSec = Math.floor((Date.now() - botStart) / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  msg.reply(`Bot Uptime: **${hours}h ${minutes}m ${seconds}s**`);
});

// !botinfo (with your credit)
bot.commands.set("botinfo", (bot, msg) => {
  const guildCount = bot.guilds.cache.size;
  const userCount = bot.users.cache.size;

  msg.reply(
    `🤖 **Bot Information:**\n` +
    `Servers: ${guildCount}\n` +
    `Users Cached: ${userCount}\n` +
    `Prefix: !\n` +
    `Mode: ARK Advanced\n` +
    `Created By: **Khan Adnan**`
  );
});

// OWNER ONLY COMMANDS

// !shutdown
bot.commands.set("shutdown", (bot, msg) => {
  if (msg.author.id !== OWNER_ID)
    return msg.reply("Only the owner can shut down the bot.");

  msg.reply("Bot shutting down…");
  setTimeout(() => {
    try { process.kill(process.pid); } catch { process.exit(0); }
  }, 2000);
});

// !restart
bot.commands.set("restart", (bot, msg) => {
  if (msg.author.id !== OWNER_ID)
    return msg.reply("Only the owner can restart the bot.");

  msg.reply("Restarting bot…");
  setTimeout(() => process.exit(1), 2000);
});

// !say <text>
bot.commands.set("say", (bot, msg, args) => {
  if (msg.author.id !== OWNER_ID)
    return msg.reply("Only the owner can use this.");

  const text = args.join(" ");
  if (!text) return msg.reply("Provide text.");
  msg.channel.send(text);
});



// ======================================
// PART 12 — ANNOUNCEMENTS (announce / poll / serverstatus)
// ======================================

// !announce <text>  (only staff)
bot.commands.set("announce", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
    return msg.reply("Only staff can make announcements.");

  const text = args.join(" ");
  if (!text) return msg.reply("Usage: !announce <text>");

  msg.channel.send(`📢 **Announcement:**\n${text}`);
});

// !poll <question> (creates 👍 👎 poll)
bot.commands.set("poll", async (bot, msg, args) => {
  const question = args.join(" ");
  if (!question) return msg.reply("Usage: !poll <question>");

  const pollMsg = await msg.channel.send(`🗳️ **Poll:** ${question}`);
  await pollMsg.react("👍");
  await pollMsg.react("👎");
});

// !serverstatus <text>  (staff only)
bot.commands.set("serverstatus", (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
    return msg.reply("Only staff can update server status.");

  const text = args.join(" ");
  if (!text) return msg.reply("Usage: !serverstatus <online/offline/restarting> or custom text");

  msg.channel.send(`🖥️ **Server Status:** ${text}`);
});



// ======================================
// PART 13 — FUN COMMANDS (8ball / choose / meme / random number)
// ======================================

// !8ball <question>
bot.commands.set("8ball", (bot, msg, args) => {
  const question = args.join(" ");
  if (!question) return msg.reply("Ask something. Example: !8ball Will I get a rex?");

  const replies = [
    "Yes.",
    "No.",
    "Definitely.",
    "Never.",
    "Ask again later.",
    "Maybe.",
    "Allah SWT knows best.",
    "Absolutely!",
    "Not a chance.",
    "100% Yes.",
    "I'm not sure, Buddy."
  ];

  const answer = replies[Math.floor(Math.random() * replies.length)];
  msg.reply(`🎱 ${answer}`);
});

// !choose option1 | option2 | option3
bot.commands.set("choose", (bot, msg, args) => {
  const text = args.join(" ");
  if (!text.includes("|"))
    return msg.reply("Use: !choose option1 | option2 | option3");

  const parts = text.split("|").map(a => a.trim()).filter(a => a.length > 0);
  if (parts.length < 2) return msg.reply("Add at least two options.");

  const choice = parts[Math.floor(Math.random() * parts.length)];
  msg.reply(`I choose: **${choice}**`);
});

// !meme (simple jokes list)
bot.commands.set("meme", (bot, msg) => {
  const memes = [
    "Rex: I lift. Spino: I swim. Giga: I ragequit.",
    "Admin when you ask for dino spawn: *No.*",
    "ARK players when they see a dilo: 💀",
    "Lag is the final boss.",
    "If it’s not dead, it’s tamable.",
    "Buddy, your FPS is crying."
  ];

  const meme = memes[Math.floor(Math.random() * memes.length)];
  msg.reply(`🤣 **Meme:** ${meme}`);
});

// !rand <min> <max>
bot.commands.set("rand", (bot, msg, args) => {
  const min = parseInt(args[0]);
  const max = parseInt(args[1]);

  if (isNaN(min) || isNaN(max))
    return msg.reply("Use: !rand <min> <max>");

  const num = Math.floor(Math.random() * (max - min + 1)) + min;
  msg.reply(`🎲 Random Number: **${num}**`);
});


// ======================================
// PART 14 — ROLE MANAGEMENT (addrole / removerole)
// ======================================

// !addrole @user <role name>
bot.commands.set("addrole", async (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
    return msg.reply("You don't have permission to manage roles.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention a user. Example: !addrole @user VIP");

  const roleName = args.slice(1).join(" ");
  if (!roleName) return msg.reply("Write a role name. Example: VIP");

  const role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase());
  if (!role) return msg.reply("Role not found.");

  user.roles.add(role)
    .then(() => msg.reply(`Added role **${role.name}** to ${user.user.tag}.`))
    .catch(() => msg.reply("I cannot add this role. Check my role position."));
});

// !removerole @user <role name>
bot.commands.set("removerole", async (bot, msg, args) => {
  if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
    return msg.reply("You don't have permission to manage roles.");

  const user = msg.mentions.members.first();
  if (!user) return msg.reply("Mention a user. Example: !removerole @user VIP");

  const roleName = args.slice(1).join(" ");
  if (!roleName) return msg.reply("Write a role name. Example: VIP");

  const role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase());
  if (!role) return msg.reply("Role not found.");

  user.roles.remove(role)
    .then(() => msg.reply(`Removed role **${role.name}** from ${user.user.tag}.`))
    .catch(() => msg.reply("I cannot remove this role. Check my role position."));
});


// ==============================
// PART — BACKUP COMMAND (!backup)
// ==============================
const { exec } = require("child_process");
const path = require("path");

// Usage: !backup quick  -> creates cxd-bot-quick.zip (no node_modules)
//        !backup full   -> creates cxd-bot-full.zip (includes node_modules)
bot.commands.set("backup", async (bot, msg, args) => {
  // owner-only
  if (msg.author.id !== OWNER_ID) return msg.reply("Only the owner can run backups.");

  // choose type
  const type = (args[0] || "quick").toLowerCase();
  const home = process.env.HOME || "/data/data/com.termux/files/home";
  const projectDir = path.join(home, "cxd-bot"); // change if your folder name differs

  // filenames
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = type === "full" ? `cxd-bot-full-${timestamp}.zip` : `cxd-bot-quick-${timestamp}.zip`;
  const outPath = path.join("/storage/emulated/0/Download", filename); // Downloads folder

  // quick mode exclude node_modules to make zip small and fast
  const zipCmd =
    type === "full"
      ? `zip -r "${outPath}" "${projectDir}"`
      : `cd "${projectDir}" && zip -r "${outPath}" . -x "node_modules/*"`;

  await msg.reply(`Starting backup (${type}) — this may take a moment.`);

  exec(zipCmd, { maxBuffer: 1024 * 1024 * 50 }, async (err, stdout, stderr) => {
    if (err) {
      console.log("Backup error:", err, stderr);
      return msg.reply("Backup failed. Check server logs.");
    }

    // Confirm file exists and size
    try {
      // send a reply with location and attempt to DM the owner with the file (if < 8MB)
      const fs = require("fs");
      const stats = fs.statSync(outPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      await msg.reply(`Backup completed: **${filename}** (${sizeMB} MB) saved to Downloads.`);

      // If file small (<7.5 MB) try DMing to owner
      if (stats.size <= 7.5 * 1024 * 1024) {
        try {
          const owner = await bot.users.fetch(OWNER_ID);
          await owner.send({ content: `Here's your backup: ${filename}`, files: [outPath] });
          await msg.reply("Backup file sent to your DMs.");
        } catch (e) {
          console.log("DM failed:", e);
          // ignore: DM may fail due to privacy settings
        }
      } else {
        await msg.reply("Backup is large — download from your phone Downloads folder.");
      }
    } catch (e) {
      console.log("After-backup error:", e);
      msg.reply("Backup finished but failed to report file size.");
    }
  });
});


// ======================================
// PART 14 — ARK ADVANCED TOOLS (breeding / imprint / boss / kibble / spawn)
// ======================================

// --- Kibble guide (expandable) ---
const kibbleGuide = {
  rex: "Exceptional Kibble",
  giga: "Exceptional Kibble",
  raptor: "Simple Kibble",
  spino: "Exceptional Kibble",
  argentavis: "Superior Kibble",
  ptera: "Regular Kibble",
  direwolf: "Superior Kibble",
  dodo: "Basic Kibble"
};

// --- Spawn codes (vanilla example codes) ---
const spawnCodes = {
  rex: `cheat SpawnDino "Blueprint'/Game/PrimalEarth/Dinos/Rex/Rex_Character_BP.Rex_Character_BP'" 500 0 0 150`,
  giga: `cheat SpawnDino "Blueprint'/Game/PrimalEarth/Dinos/Gigant/Gigant_Character_BP.Gigant_Character_BP'" 500 0 0 150`,
  raptor: `cheat SpawnDino "Blueprint'/Game/PrimalEarth/Dinos/Raptor/Raptor_Character_BP.Raptor_Character_BP'" 500 0 0 150`,
  spino: `cheat SpawnDino "Blueprint'/Game/PrimalEarth/Dinos/Spino/Spino_Character_BP.Spino_Character_BP'" 500 0 0 150`
};

// --- Boss requirements sample (expand per map/diff) ---
const bossReq = {
  "island-easy": "Recommended: 10x Rex or mixed 20k total HP | High saddle durability | 2-3 healers (Daedon/Yuty).",
  "island-medium": "Recommended: 12x Rex (30k HP) | Yuty+Daedon support | Strong saddles.",
  "island-hard": "Recommended: 16-20x Rex (35k HP+) | Multiple healers | Good tribe coordination.",
  "lostisland-easy": "Theriz/Spino pack recommended | Bring enough meds and kibble.",
  "lostisland-hard": "Mixed heavy lineup (Rex+Theriz+Spino) | High-level riders required."
};

// ------------------------
// Breeding estimator
// Usage: !breed <dino> <maleLvl> <femaleLvl>
// Output: estimated baby level (avg) and basic guidance
// ------------------------
bot.commands.set("breed", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  const male = parseInt(args[1]);
  const female = parseInt(args[2]);

  if (!dino || isNaN(male) || isNaN(female))
    return msg.reply("Usage: !breed <dino> <maleLvl> <femaleLvl>");

  const avg = Math.floor((male + female) / 2);
  let note = "Baby level roughly the average of parents.";
  if (Math.abs(male - female) > 40) note = "Parents are very different levels — baby level may skew toward higher-level parent.";
  msg.reply(`🍼 **Breed Estimate for ${dino.toUpperCase()}**\nEstimated baby level: **${avg}**\nNote: ${note}`);
});

// ------------------------
// Imprint calculator
// Usage: !imprint <current%> <target%>
// Example: !imprint 40 100
// ------------------------
bot.commands.set("imprint", (bot, msg, args) => {
  const current = parseFloat(args[0]);
  const target = parseFloat(args[1]);

  if (isNaN(current) || isNaN(target))
    return msg.reply("Usage: !imprint <current%> <target%>  (numbers only)");

  if (target <= current) return msg.reply("Target must be greater than current.");

  const needed = +(target - current).toFixed(2);
  // rough time estimate: not implemented (keeps simple)
  msg.reply(`🧸 Imprint: you need **${needed}%** more imprint to reach ${target}%.`);
});

// ------------------------
// Boss requirements
// Usage: !boss <map> <difficulty>
// Example: !boss island easy
// ------------------------
bot.commands.set("boss", (bot, msg, args) => {
  if (!args.length) return msg.reply("Usage: !boss <map> <difficulty>  e.g. !boss island easy");

  const key = args.join("-").toLowerCase();
  if (!bossReq[key]) return msg.reply("No preset for that map/difficulty. Example keys: island-easy, island-medium, island-hard, lostisland-hard");

  msg.reply(`👑 **Boss Requirements — ${args.join(" ").toUpperCase()}**\n${bossReq[key]}`);
});

// ------------------------
// Kibble guide
// Usage: !kibble <dino>
// ------------------------
bot.commands.set("kibble", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  if (!dino) return msg.reply("Usage: !kibble <dino>");

  const kib = kibbleGuide[dino];
  if (!kib) return msg.reply("No kibble data for this dino yet.");
  msg.reply(`🍗 **${dino.toUpperCase()}** prefers **${kib}**.`);
});

// ------------------------
// Spawn codes
// Usage: !spawn <dino>
// ------------------------
bot.commands.set("spawn", (bot, msg, args) => {
  const dino = args[0]?.toLowerCase();
  if (!dino) return msg.reply("Usage: !spawn <dino>");

  const code = spawnCodes[dino];
  if (!code) return msg.reply("No spawn code for this dino yet.");
  msg.reply(`🔧 **Spawn Code for ${dino.toUpperCase()}**\n\`${code}\``);
});

// ------------------------
// Simple resource calculator (eg: kibble materials) - example command
// Usage: !kibblecalc <kibbleType> <amount>
// ------------------------
bot.commands.set("kibblecalc", (bot, msg, args) => {
  const type = args[0]?.toLowerCase();
  const amount = parseInt(args[1]) || 1;
  if (!type) return msg.reply("Usage: !kibblecalc <kibbleType> <amount>");

  // example: simple preset values (you can expand later)
  const recipes = {
    "regular": { eggs: 1, meat: 1 },
    "superior": { eggs: 1, meat: 2, prime: 1 },
    "exceptional": { eggs: 2, meat: 3, prime: 2 }
  };

  if (!recipes[type]) return msg.reply("Unknown kibble type. Example: regular, superior, exceptional");

  const r = recipes[type];
  msg.reply(`Kibble calc for **${amount} ${type} kibble**:\nEggs: ${r.eggs * amount}\nMeat: ${r.meat * amount}${r.prime ? `\nPrime: ${r.prime * amount}` : ""}`);
});



// ==============================
// SAFE AFK MODULE — paste once (idempotent, no duplicate requires)
// Place this after your bot and prefix are defined (after bot.commands exists)
// ==============================

/* Safety guards */
if (typeof bot === "undefined") throw new Error("AFK module: 'bot' is not defined. Paste after bot is created.");
if (typeof prefix === "undefined") prefix = "!"; // fallback if you accidentally removed prefix

// Create single global AFK store so re-pasting won't break
if (!global.__cxd_afk_map) global.__cxd_afk_map = new Map();
const AFK = global.__cxd_afk_map;

// Ensure commands map exists
if (!bot.commands) bot.commands = new Map();

// Helper to format relative timestamp (Discord style)
function discordRelativeTimestamp(ms) {
  return Math.floor(ms / 1000);
}

/* Command: !afk <reason> */
bot.commands.set("afk", (botInstance, msg, args) => {
  try {
    const reason = args && args.length ? args.join(" ").trim() : "Away";
    AFK.set(msg.author.id, { reason, since: Date.now(), tag: msg.author.tag });
    return msg.reply(`You are now AFK: ${reason}`).catch(() => {});
  } catch (e) {
    console.log("AFK command error:", e);
  }
});

/* Command: !back (manual remove) */
bot.commands.set("back", (botInstance, msg) => {
  try {
    if (!AFK.has(msg.author.id)) return msg.reply("You are not AFK.").catch(() => {});
    AFK.delete(msg.author.id);
    return msg.reply("Welcome back — your AFK status has been removed.").catch(() => {});
  } catch (e) {
    console.log("AFK back command error:", e);
  }
});

/* Add single messageCreate handler (only once) */
if (!global.__cxd_afk_handler_added) {
  global.__cxd_afk_handler_added = true;

  bot.on("messageCreate", (msg) => {
    try {
      if (!msg || !msg.author) return;
      if (msg.author.bot) return;

      // ignore command messages so using !afk doesn't auto-clear AFK
      if (typeof prefix === "string" && msg.content.startsWith(prefix)) return;

      // If author was AFK and now sent a normal message -> remove AFK
      if (AFK.has(msg.author.id)) {
        AFK.delete(msg.author.id);
        msg.reply(`${msg.author}, welcome back — I removed your AFK status.`).catch(() => {});
      }

      // Notify for mentioned AFK users (one notice per mentioned user)
      if (msg.mentions && msg.mentions.users && msg.mentions.users.size > 0) {
        const seen = new Set();
        msg.mentions.users.forEach((u) => {
          if (!u || seen.has(u.id)) return;
          if (AFK.has(u.id)) {
            const d = AFK.get(u.id);
            const ts = discordRelativeTimestamp(d.since);
            msg.channel.send(`${d.tag} is AFK: **${d.reason}** — <t:${ts}:R>`).catch(() => {});
            seen.add(u.id);
          }
        });
      }
    } catch (err) {
      console.log("AFK handler error:", err);
    }
  });
}



// ==============================
// SAFE AUTOROLE MODULE (single paste)
// Gives a role to new members, with commands to set/clear the role
// Uses global guards so it is idempotent and won't redeclare things
// ==============================

/* --- safe shared libs (attach to global to avoid redeclaring) --- */
if (!global.__cxd_libs) {
  global.__cxd_libs = {};
  try { global.__cxd_libs.fs = require("fs"); } catch (e) { global.__cxd_libs.fs = null; }
  try { global.__cxd_libs.path = require("path"); } catch (e) { global.__cxd_libs.path = null; }
}
const _fs = global.__cxd_libs.fs;
const _path = global.__cxd_libs.path;

/* --- persistence file --- */
const HOME = process.env.HOME || "/data/data/com.termux/files/home";
const DATA_FILE = (_path ? _path.join(HOME, "cxd-autorole.json") : HOME + "/cxd-autorole.json");

/* --- global store so re-pasting is safe --- */
if (!global.__cxd_autorole) global.__cxd_autorole = { roleId: null, loaded: false };
const AUTO = global.__cxd_autorole;

/* --- load saved autorole (if fs available) --- */
if (!AUTO.loaded && _fs) {
  try {
    if (_fs.existsSync(DATA_FILE)) {
      const raw = _fs.readFileSync(DATA_FILE, "utf8");
      const json = JSON.parse(raw || "{}");
      AUTO.roleId = json.roleId || null;
    }
  } catch (e) {
    console.log("Autorole load error:", e.message || e);
  }
  AUTO.loaded = true;
}

/* --- ensure commands map exists --- */
if (!bot.commands) bot.commands = new Map();

/* --- setautorole: staff only --- */
bot.commands.set("setautorole", (botInst, msg, args) => {
  try {
    if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
      return msg.reply("You don't have permission to set the autorole.");

    if (!args.length && msg.mentions.roles.size === 0)
      return msg.reply("Usage: !setautorole <role name or mention>");

    // try mention first
    let role = msg.mentions.roles.first();
    if (!role) {
      const roleName = args.join(" ").toLowerCase();
      role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === roleName);
    }

    if (!role) return msg.reply("Role not found.");

    AUTO.roleId = role.id;

    // persist
    if (_fs) {
      try {
        _fs.writeFileSync(DATA_FILE, JSON.stringify({ roleId: AUTO.roleId }), "utf8");
      } catch (e) {
        console.log("Autorole save error:", e.message || e);
      }
    }

    return msg.reply(`Auto-role set to **${role.name}**`);
  } catch (err) {
    console.log("setautorole error:", err);
    return msg.reply("Failed to set autorole.");
  }
});

/* --- clearautorole: staff only --- */
bot.commands.set("clearautorole", (botInst, msg) => {
  try {
    if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
      return msg.reply("You don't have permission to clear the autorole.");

    AUTO.roleId = null;
    if (_fs) {
      try { if (_fs.existsSync(DATA_FILE)) _fs.unlinkSync(DATA_FILE); } catch (e) {}
    }

    return msg.reply("Auto-role cleared.");
  } catch (err) {
    console.log("clearautorole error:", err);
    return msg.reply("Failed to clear autorole.");
  }
});

/* --- status command (optional) --- */
bot.commands.set("autorolestatus", (botInst, msg) => {
  try {
    if (!AUTO.roleId) return msg.reply("No autorole is set.");
    const r = msg.guild.roles.cache.get(AUTO.roleId);
    return msg.reply(`Current autorole: **${r ? r.name : "Role not found (deleted)"}**`);
  } catch (e) {
    console.log("autorolestatus error:", e);
    return msg.reply("Could not fetch autorole status.");
  }
});

/* --- give role on join (add handler only once) --- */
if (!global.__cxd_autorole_handler_added) {
  global.__cxd_autorole_handler_added = true;

  bot.on("guildMemberAdd", async (member) => {
    try {
      if (!AUTO.roleId) return;
      const role = member.guild.roles.cache.get(AUTO.roleId);
      if (!role) return; // role removed or changed

      // try to add role (ignore errors)
      await member.roles.add(role).catch((e) => {
        console.log("Autorole add failed:", e.message || e);
      });

      // send a short welcome (if exists) to welcome or general channel
      const ch =
        member.guild.channels.cache.find(c => c.name === "welcome" && c.isTextBased?.()) ||
        member.guild.channels.cache.find(c => c.name === "general" && c.isTextBased?.());

      if (ch) {
        ch.send(`Welcome ${member.user.tag} — you were given the **${role.name}** role.`).catch(() => {});
      }
    } catch (err) {
      console.log("Autorole member join error:", err);
    }
  });
}



// ======================================
// PART 15 — ARK EXTRA TOOLS (tamecalc / torpor / saddle / imprintcalc / breed-delta / kibblerecipes)
// ======================================

// Note: these are simple calculators and guides (expand data as you like)

// --- Base presets (expandable) ---
const arkPresets = {
  // torpor per narcotic or tranquilizer example values (approx)
  narcotic: { torpor: 20 },
  tranqArrow: { torpor: 40 },
  tranqDart: { torpor: 60 },

  // saddle resource examples (per saddle)
  saddleResources: {
    rex: { hide: 120, fiber: 60, hideBulk: false },     // example numbers
    spino: { hide: 90, fiber: 45 },
    argentavis: { hide: 40, fiber: 10, cementing: 20 }
  },

  // imprint values per action (example default)
  imprintPerActionPercent: 5, // each baby action gives 5% imprint (you can change per dino in future)
};

// ------------------------
// !tamecalc <foodValue> <consumptionRate> <startingTorpor> <dinoTorpor>
// Quick rough estimate of how long until tame if feeding continuously
// Example: !tamecalc 100 1 500 1500
// ------------------------
bot.commands.set("tamecalc", (bot, msg, args) => {
  const foodValue = parseFloat(args[0]);
  const consumption = parseFloat(args[1]);
  const startTorpor = parseFloat(args[2]);
  const dinoTorpor = parseFloat(args[3]);

  if ([foodValue, consumption, startTorpor, dinoTorpor].some(v => isNaN(v))) {
    return msg.reply("Usage: !tamecalc <foodValue> <consumptionRate> <startTorpor> <dinoTorpor>\nExample: !tamecalc 100 1 500 1500");
  }

  // rough steps
  // 1) how many feed ticks until tame if torpor stays above 0: assume each tick foodValue is added to 'progress'
  const feedTicks = Math.ceil(dinoTorpor / foodValue);
  const approxMinutes = feedTicks * (consumption > 0 ? (consumption / 60) : 1); // rough conversion
  msg.reply(
    `🦖 Tame Calc (rough):\n` +
    `Feed ticks needed: ${feedTicks}\n` +
    `Approx minutes (very rough): ${Math.ceil(approxMinutes)}\n` +
    `Note: This is a simplified estimate. Use exact in-game values for precise results.`
  );
});

// ------------------------
// !torpor <weapon> <shots> <baseTorpor>
// Returns estimated torpor applied
// Example: !torpor tranqDart 3 100
// ------------------------
bot.commands.set("torpor", (bot, msg, args) => {
  const weapon = args[0];
  const shots = parseInt(args[1]);
  const base = parseFloat(args[2]) || 0;

  if (!weapon || isNaN(shots)) return msg.reply("Usage: !torpor <narcotic|tranqArrow|tranqDart> <shots> <baseTorpor(optional)>\nExample: !torpor tranqDart 3 100");

  const preset = arkPresets[weapon] || arkPresets.narcotic;
  const perShot = preset.torpor || 0;
  const total = base + perShot * shots;

  msg.reply(`💊 Torpor Estimate:\nWeapon: ${weapon}\nShots: ${shots}\nTorpor per shot: ${perShot}\nTotal torpor (including base ${base}): ${total}`);
});

// ------------------------
// !saddle <dino> <amount>
// Calculates required materials for <amount> saddles
// Example: !saddle rex 2
// ------------------------
bot.commands.set("saddle", (bot, msg, args) => {
  const dino = (args[0] || "").toLowerCase();
  const amount = parseInt(args[1]) || 1;
  if (!dino) return msg.reply("Usage: !saddle <dino> <amount>\nExample: !saddle rex 2");

  const s = arkPresets.saddleResources[dino];
  if (!s) return msg.reply("No saddle data for that dino yet.");

  const lines = Object.keys(s).filter(k => k !== "hideBulk").map(k => {
    return `${k}: ${s[k] * amount}`;
  });

  msg.reply(`🪓 Saddle materials for ${amount} ${dino} saddle(s):\n${lines.join("\n")}`);
});

// ------------------------
// !imprintcalc <current%> <target%> <perActionPercent?>
// Example: !imprintcalc 40 100 5
// ------------------------
bot.commands.set("imprintcalc", (bot, msg, args) => {
  const cur = parseFloat(args[0]);
  const target = parseFloat(args[1]);
  const per = args[2] ? parseFloat(args[2]) : arkPresets.imprintPerActionPercent;

  if (isNaN(cur) || isNaN(target) || isNaN(per)) return msg.reply("Usage: !imprintcalc <current%> <target%> <perActionPercent(optional)>\nExample: !imprintcalc 40 100 5");

  if (target <= cur) return msg.reply("Target must be greater than current.");

  const needed = target - cur;
  const actions = Math.ceil(needed / per);

  msg.reply(`🧸 Imprint Calculator:\nCurrent: ${cur}%\nTarget: ${target}%\nPer action: ${per}%\nActions needed: ${actions}\n(Estimate; some dinos differ in real game.)`);
});

// ------------------------
// !breeddelta <maleLvl> <femaleLvl>
// Shows expected baby level range (min, avg, max) with simple assumptions
// Example: !breeddelta 150 160
// ------------------------
bot.commands.set("breeddelta", (bot, msg, args) => {
  const male = parseInt(args[0]);
  const female = parseInt(args[1]);
  if (isNaN(male) || isNaN(female)) return msg.reply("Usage: !breeddelta <maleLvl> <femaleLvl>\nExample: !breeddelta 150 160");

  const avg = Math.floor((male + female) / 2);
  const min = Math.max(1, Math.floor(Math.min(male, female) * 0.9));
  const max = Math.ceil(Math.max(male, female) * 1.1);

  msg.reply(`🍼 Breeding Delta:\nMale: ${male}\nFemale: ${female}\nEstimated baby level (min - avg - max): ${min} - ${avg} - ${max}\nNote: Game taming/breeding mechanics are more complex; this is a simple estimate.`);
});

// ------------------------
// !kibblerecipes <type> <amount>
// Shows materials for a given kibble 'type' (basic set)
// Example: !kibblerecipes exceptional 3
// ------------------------
bot.commands.set("kibblerecipes", (bot, msg, args) => {
  const type = (args[0] || "").toLowerCase();
  const amount = parseInt(args[1]) || 1;
  if (!type) return msg.reply("Usage: !kibblerecipes <regular|superior|exceptional> <amount>\nExample: !kibblerecipes exceptional 3");

  const recipes = {
    regular: { eggs: 1, meat: 1, berries: 5 },
    superior: { eggs: 1, meat: 2, prime: 1 },
    exceptional: { eggs: 2, meat: 3, prime: 2, rareFlower: 1 }
  };

  if (!recipes[type]) return msg.reply("Unknown kibble type. Use regular, superior, exceptional.");

  const r = recipes[type];
  const lines = Object.keys(r).map(k => `${k}: ${r[k] * amount}`);
  msg.reply(`🍗 Kibble for ${amount}x ${type} kibble:\n${lines.join("\n")}`);
});


// ======================================
// PART — GIVEAWAY SYSTEM (safe, idempotent)
// Commands:
//  - !gcreate <seconds> <prize>   (staff/owner only)
//  - !gstop <messageId>           (owner only) optional
// Behavior:
//  - Posts giveaway message, reacts with 🎉
//  - After duration picks random reactor (excluding bots) and announces
// ======================================

/* guards */
if (typeof bot === "undefined") throw new Error("Giveaway module: 'bot' not defined. Paste after bot creation.");
if (!bot.commands) bot.commands = new Map();
if (typeof prefix === "undefined") prefix = "!";

/* single global store to avoid duplication */
if (!global.__cxd_giveaways) global.__cxd_giveaways = { active: new Map(), created: false };

/* helper to create giveaway post */
function publishGiveaway(channel, durationSec, prize, ownerId) {
  const createdAt = Date.now();
  const endAt = createdAt + durationSec * 1000;

  const embed = {
    title: "🎉 Giveaway!",
    description: `Prize: **${prize}**\nReact with 🎉 to enter!\nEnds <t:${Math.floor(endAt/1000)}:R>`,
    color: 0x00AE86,
    footer: { text: `Hosted by ${ownerId}` }
  };

  return channel.send({ embeds: [embed] }).then(async (m) => {
    try { await m.react("🎉"); } catch (e) {}
    return { message: m, endAt, prize, ownerId };
  });
}

/* command: !gcreate <seconds> <prize> */
bot.commands.set("gcreate", async (botInst, msg, args) => {
  try {
    if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild) && msg.author.id !== OWNER_ID)
      return msg.reply("You don't have permission to create giveaways.");

    const seconds = parseInt(args[0]);
    if (isNaN(seconds) || seconds <= 0) return msg.reply("Usage: !gcreate <seconds> <prize>");

    const prize = args.slice(1).join(" ").trim();
    if (!prize) return msg.reply("Please provide a prize. Example: !gcreate 60 Rare Saddle");

    const info = await publishGiveaway(msg.channel, seconds, prize, msg.author.tag);

    // store active giveaway
    const gId = info.message.id;
    global.__cxd_giveaways.active.set(gId, { ...info, channelId: msg.channel.id });

    msg.reply(`Giveaway started for **${prize}** (message id: ${gId}). I will pick a winner after ${seconds}s.`);

    // schedule end
    setTimeout(async () => {
      try {
        // refresh message and fetch reaction users
        const ch = await bot.channels.fetch(info.message.channel.id).catch(()=>null);
        if (!ch) {
          global.__cxd_giveaways.active.delete(gId);
          return;
        }
        const m = await ch.messages.fetch(gId).catch(()=>null);
        if (!m) {
          global.__cxd_giveaways.active.delete(gId);
          return;
        }

        const reaction = m.reactions.cache.get("🎉");
        if (!reaction) {
          ch.send(`No entries for the giveaway **${prize}**. No winner.`).catch(()=>{});
          global.__cxd_giveaways.active.delete(gId);
          return;
        }

        // fetch users and filter bots
        const users = await reaction.users.fetch();
        const entrants = users.filter(u => !u.bot).map(u => u);
        if (entrants.length === 0) {
          ch.send(`No valid entries for **${prize}**. No winner.`).catch(()=>{});
          global.__cxd_giveaways.active.delete(gId);
          return;
        }

        // pick random
        const winner = entrants[Math.floor(Math.random() * entrants.length)];
        ch.send(`🎉 Congratulations ${winner}, you won **${prize}**!`).catch(()=>{});
      } catch (err) {
        console.log("Giveaway end error:", err);
      } finally {
        global.__cxd_giveaways.active.delete(gId);
      }
    }, seconds * 1000);

  } catch (err) {
    console.log("!gcreate error:", err);
    msg.reply("Failed to start giveaway.");
  }
});

/* optional: manual stop (owner only): !gstop <messageId> */
bot.commands.set("gstop", async (botInst, msg, args) => {
  try {
    if (msg.author.id !== OWNER_ID) return msg.reply("Only owner can stop giveaways manually.");

    const msgId = args[0];
    if (!msgId) return msg.reply("Usage: !gstop <messageId>");

    const info = global.__cxd_giveaways.active.get(msgId);
    if (!info) return msg.reply("No active giveaway with that message id.");

    // try to process the same as timeout handler
    const ch = await bot.channels.fetch(info.message.channel.id).catch(()=>null);
    if (!ch) return msg.reply("Channel not found.");
    const m = await ch.messages.fetch(msgId).catch(()=>null);
    if (!m) return msg.reply("Message not found.");

    const reaction = m.reactions.cache.get("🎉");
    const users = reaction ? (await reaction.users.fetch()).filter(u=>!u.bot) : [];
    if (users.length === 0) {
      ch.send(`No valid entries for **${info.prize}**. No winner.`).catch(()=>{});
    } else {
      const entrants = users.map(u => u);
      const winner = entrants[Math.floor(Math.random() * entrants.length)];
      ch.send(`🎉 Congratulations ${winner}, you won **${info.prize}**!`).catch(()=>{});
    }

    global.__cxd_giveaways.active.delete(msgId);
    return msg.reply("Giveaway processed and stopped.");
  } catch (err) {
    console.log("!gstop error:", err);
    return msg.reply("Failed to stop giveaway.");
  }
});



// ==============================
// SAFE AUTO-RESPOND MODULE v2
// Idempotent and uses unique names to avoid collisions
// Commands: !addresponse, !delresponse, !listresponses
// File: ~/cxd-responses.json
// ==============================

/* Sanity guards */
if (typeof bot === "undefined") throw new Error("Auto-respond v2: 'bot' is not defined. Paste after bot creation.");
if (!bot.commands) bot.commands = new Map();
if (typeof prefix === "undefined") prefix = "!";

/* Unique shared object to avoid clashing with other modules */
if (!global.__cxd_autoresp_v2) global.__cxd_autoresp_v2 = { init: false };

/* Only initialize once */
if (!global.__cxd_autoresp_v2.init) {
  global.__cxd_autoresp_v2.init = true;

  // require modules into uniquely named variables to avoid duplicate-const errors
  let fs_ar = null;
  let path_ar = null;
  try { fs_ar = require("fs"); } catch (e) { fs_ar = null; }
  try { path_ar = require("path"); } catch (e) { path_ar = null; }

  const HOME_AR = process.env.HOME || "/data/data/com.termux/files/home";
  const RESP_FILE_AR = path_ar ? path_ar.join(HOME_AR, "cxd-responses.json") : HOME_AR + "/cxd-responses.json";

  // in-memory Map for triggers -> replies
  const RESP_MAP_AR = new Map();

  // load existing responses (if file present)
  (function loadResponses() {
    if (!fs_ar) return;
    try {
      if (fs_ar.existsSync(RESP_FILE_AR)) {
        const raw = fs_ar.readFileSync(RESP_FILE_AR, "utf8");
        const json = JSON.parse(raw || "{}");
        Object.keys(json).forEach(k => RESP_MAP_AR.set(k, json[k]));
      }
    } catch (err) {
      console.log("Auto-respond v2 load error:", err && err.message ? err.message : err);
    }
  })();

  // save helper
  function saveResponsesAR() {
    if (!fs_ar) return;
    try {
      const obj = {};
      for (const [k, v] of RESP_MAP_AR.entries()) obj[k] = v;
      fs_ar.writeFileSync(RESP_FILE_AR, JSON.stringify(obj, null, 2), "utf8");
    } catch (err) {
      console.log("Auto-respond v2 save error:", err && err.message ? err.message : err);
    }
  }

  // addresponse (staff)
  bot.commands.set("addresponse", (botInst, msg, args) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages) && msg.author.id !== OWNER_ID)
        return msg.reply("You don't have permission to add responses.");

      const raw = args.join(" ").split("|");
      if (raw.length < 2) return msg.reply("Usage: !addresponse trigger | reply");

      const trigger = raw[0].trim().toLowerCase();
      const reply = raw.slice(1).join("|").trim();
      if (!trigger || !reply) return msg.reply("Trigger and reply cannot be empty.");

      RESP_MAP_AR.set(trigger, reply);
      saveResponsesAR();
      return msg.reply(`Added auto-response for trigger: **${trigger}**`);
    } catch (err) {
      console.log("!addresponse v2 error:", err);
      return msg.reply("Failed to add response.");
    }
  });

  // delresponse (staff)
  bot.commands.set("delresponse", (botInst, msg, args) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages) && msg.author.id !== OWNER_ID)
        return msg.reply("You don't have permission to delete responses.");

      const trigger = args.join(" ").trim().toLowerCase();
      if (!trigger) return msg.reply("Usage: !delresponse trigger");
      if (!RESP_MAP_AR.has(trigger)) return msg.reply("That trigger does not exist.");

      RESP_MAP_AR.delete(trigger);
      saveResponsesAR();
      return msg.reply(`Deleted auto-response for trigger: **${trigger}**`);
    } catch (err) {
      console.log("!delresponse v2 error:", err);
      return msg.reply("Failed to delete response.");
    }
  });

  // listresponses
  bot.commands.set("listresponses", (botInst, msg) => {
    try {
      if (RESP_MAP_AR.size === 0) return msg.reply("No auto-responses configured.");
      let out = "**Auto-Responses:**\n";
      for (const [k, v] of RESP_MAP_AR.entries()) out += `• ${k}  ->  ${v}\n`;
      if (out.length > 1500) {
        msg.author.send(out).catch(() => msg.reply("Too many responses; I sent you a DM."));
      } else {
        msg.reply(out);
      }
    } catch (err) {
      console.log("!listresponses v2 error:", err);
      return msg.reply("Failed to list responses.");
    }
  });

  // message listener (only once)
  bot.on("messageCreate", (msg) => {
    try {
      if (!msg || !msg.author) return;
      if (msg.author.bot) return;
      // ignore command messages
      if (typeof prefix === "string" && msg.content.startsWith(prefix)) return;

      const content = msg.content.toLowerCase();
      for (const [trigger, reply] of RESP_MAP_AR.entries()) {
        if (content.includes(trigger)) {
          msg.channel.send(reply).catch(() => {});
          break;
        }
      }
    } catch (err) {
      console.log("Auto-respond v2 handler error:", err);
    }
  });

  // make the map accessible for debugging if needed (safe)
  global.__cxd_autoresp_v2.map = RESP_MAP_AR;
}


// ==============================
// SAFE WELCOME SYSTEM (embed + auto-role)
// Commands:
//  - !setwelcomechannel #channel      (staff)
//  - !setwelcomerole @Role            (staff)
//  - !setwelcomemsg <message>         (staff) use {user} and {server}
//  - !togglewelcomeembed              (staff) on/off
//  - !welcomeinfo                      (shows current settings)
// Behavior:
//  - On member join: give role (if set) and send message or embed in welcome channel
// File: ~/cxd-welcome.json
// ==============================

/* Guards */
if (typeof bot === "undefined") throw new Error("Welcome module: 'bot' not defined. Paste after bot creation.");
if (!bot.commands) bot.commands = new Map();
if (typeof prefix === "undefined") prefix = "!";

/* Single global object to avoid duplication */
if (!global.__cxd_welcome) global.__cxd_welcome = { init: false };

if (!global.__cxd_welcome.init) {
  global.__cxd_welcome.init = true;

  // unique requires
  let _fs_w = null;
  let _path_w = null;
  try { _fs_w = require("fs"); } catch (e) { _fs_w = null; }
  try { _path_w = require("path"); } catch (e) { _path_w = null; }

  const HOME_W = process.env.HOME || "/data/data/com.termux/files/home";
  const WFILE = _path_w ? _path_w.join(HOME_W, "cxd-welcome.json") : HOME_W + "/cxd-welcome.json";

  // in-memory store
  const STORE = {
    // structure: guildId -> { channelId, roleId, message, embed }
    data: new Map()
  };

  // load from disk
  (function loadWelcome() {
    if (!_fs_w) return;
    try {
      if (_fs_w.existsSync(WFILE)) {
        const raw = _fs_w.readFileSync(WFILE, "utf8");
        const json = JSON.parse(raw || "{}");
        Object.keys(json).forEach(gid => STORE.data.set(gid, json[gid]));
      }
    } catch (e) {
      console.log("Welcome load error:", e && e.message ? e.message : e);
    }
  })();

  // save helper
  function saveWelcome() {
    if (!_fs_w) return;
    try {
      const obj = {};
      for (const [k,v] of STORE.data.entries()) obj[k] = v;
      _fs_w.writeFileSync(WFILE, JSON.stringify(obj, null, 2), "utf8");
    } catch (e) {
      console.log("Welcome save error:", e && e.message ? e.message : e);
    }
  }

  // helper: get guild settings (create default if needed)
  function getGuildSettings(guildId) {
    if (!STORE.data.has(guildId)) {
      STORE.data.set(guildId, { channelId: null, roleId: null, message: "Welcome {user} to {server}!", embed: true });
    }
    return STORE.data.get(guildId);
  }

  // ---------- Commands ----------

  // set welcome channel
  bot.commands.set("setwelcomechannel", (botInst, msg, args) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
        return msg.reply("You don't have permission.");

      const ch = msg.mentions.channels.first();
      if (!ch) return msg.reply("Mention the channel. Example: !setwelcomechannel #welcome");

      const settings = getGuildSettings(msg.guild.id);
      settings.channelId = ch.id;
      saveWelcome();
      return msg.reply(`Welcome channel set to ${ch}.`);
    } catch (err) {
      console.log("setwelcomechannel error:", err);
      return msg.reply("Failed to set welcome channel.");
    }
  });

  // set welcome role
  bot.commands.set("setwelcomerole", (botInst, msg, args) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
        return msg.reply("You don't have permission.");

      const role = msg.mentions.roles.first();
      if (!role) return msg.reply("Mention the role. Example: !setwelcomerole @Member");

      const settings = getGuildSettings(msg.guild.id);
      settings.roleId = role.id;
      saveWelcome();
      return msg.reply(`Welcome role set to **${role.name}**.`);
    } catch (err) {
      console.log("setwelcomerole error:", err);
      return msg.reply("Failed to set welcome role.");
    }
  });

  // set welcome message
  bot.commands.set("setwelcomemsg", (botInst, msg, args) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
        return msg.reply("You don't have permission.");

      const text = args.join(" ").trim();
      if (!text) return msg.reply("Usage: !setwelcomemsg Welcome {user} to {server}!");

      const settings = getGuildSettings(msg.guild.id);
      settings.message = text;
      saveWelcome();
      return msg.reply("Welcome message updated.");
    } catch (err) {
      console.log("setwelcomemsg error:", err);
      return msg.reply("Failed to set welcome message.");
    }
  });

  // toggle embed on/off
  bot.commands.set("togglewelcomeembed", (botInst, msg) => {
    try {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
        return msg.reply("You don't have permission.");

      const settings = getGuildSettings(msg.guild.id);
      settings.embed = !settings.embed;
      saveWelcome();
      return msg.reply(`Welcome embed is now **${settings.embed ? "ON" : "OFF"}**.`);
    } catch (err) {
      console.log("togglewelcomeembed error:", err);
      return msg.reply("Failed to toggle embed.");
    }
  });

  // show welcome info
  bot.commands.set("welcomeinfo", (botInst, msg) => {
    try {
      const settings = getGuildSettings(msg.guild.id);
      const ch = settings.channelId ? `<#${settings.channelId}>` : "Not set";
      const role = settings.roleId ? `<@&${settings.roleId}>` : "Not set";
      const message = settings.message || "Not set";
      const embed = settings.embed ? "ON" : "OFF";
      return msg.reply(`**Welcome Settings:**\nChannel: ${ch}\nRole: ${role}\nEmbed: ${embed}\nMessage: ${message}`);
    } catch (err) {
      console.log("welcomeinfo error:", err);
      return msg.reply("Failed to fetch welcome info.");
    }
  });

  // ---------- Member join handler (only once) ----------
  bot.on("guildMemberAdd", async (member) => {
    try {
      const settings = getGuildSettings(member.guild.id);
      // give role if set
      if (settings.roleId) {
        const role = member.guild.roles.cache.get(settings.roleId);
        if (role) {
          await member.roles.add(role).catch(() => {});
        }
      }

      // send message if channel set
      if (settings.channelId) {
        const ch = member.guild.channels.cache.get(settings.channelId);
        if (!ch || !ch.isTextBased?.()) return;

        // prepare content
        const raw = settings.message || "Welcome {user} to {server}!";
        const content = raw.replace(/{user}/gi, `<@${member.id}>`).replace(/{server}/gi, member.guild.name);

        if (settings.embed) {
          // build an embed (use minimal fields to avoid dependency changes)
          const embed = {
            title: `Welcome to ${member.guild.name}!`,
            description: content,
            thumbnail: { url: member.user.displayAvatarURL?.({ dynamic: true }) || null },
            color: 0x00AE86,
            footer: { text: `Member #${member.guild.memberCount}` }
          };
          ch.send({ embeds: [embed] }).catch(() => {});
        } else {
          ch.send(content).catch(() => {});
        }
      }
    } catch (err) {
      console.log("guildMemberAdd welcome error:", err && err.message ? err.message : err);
    }
  });

  // expose store for debugging if needed
  global.__cxd_welcome.store = STORE;
}


// ==============================
// SAFE EXPORT COMMAND (NO ERRORS)
// Creates ZIP and moves to Downloads folder
// OWNER ONLY
// ==============================

const { exec: exec_export } = require("child_process");

bot.commands.set("export", (botInst, msg) => {
  try {
    // Only owner
    if (msg.author.id !== OWNER_ID)
      return msg.reply("Only the owner can export the bot.");

    const fileName_exp = `cxd-backup-${Date.now()}.zip`;

    msg.reply("Exporting backup… please wait ⏳");

    // Step 1: make ZIP
    exec_export(`zip -r ${fileName_exp} *`, (zipErr) => {
      if (zipErr) {
        console.log("Export ZIP error:", zipErr);
        return msg.reply("❌ Could not create ZIP.");
      }

      // Step 2: move to Downloads
      exec_export(`mv ${fileName_exp} ~/storage/downloads/`, (mvErr) => {
        if (mvErr) {
          console.log("Export move error:", mvErr);
          return msg.reply("❌ ZIP created but could not move to Downloads.");
        }

        msg.reply(`✅ Backup created!\nCheck **Downloads**:\n**${fileName_exp}**`);
      });
    });

  } catch (err) {
    console.log("Export command fatal error:", err);
    msg.reply("❌ Export failed unexpectedly.");
  }
});
