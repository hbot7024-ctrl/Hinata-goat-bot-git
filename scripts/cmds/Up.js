
const os = require("os");
const fs = require("fs");

module.exports = {
  config: {
    name: "up",
    aliases: ["uptime", "status"],
    version: "1.1.0",
    author: "FARHAN ABIR",
    countDown: 5,
    role: 0,
    shortDescription: "Bot uptime status",
    longDescription: "Show bot uptime and system information",
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ api, event }) {
    try {
      const formatTime = (seconds) => {
        const d = Math.floor(seconds / 86400);
        const h = Math.floor((seconds % 86400) / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);

        return [
          d ? `${d}ᴅ` : "",
          h ? `${h}ʜ` : "",
          m ? `${m}ᴍ` : "",
          `${s}ꜱ`
        ].filter(Boolean).join(" ");
      };

      // Bot uptime
      const botUp = process.uptime();

      // System uptime
      const sysUp = os.uptime();

      // RAM information
      const totalMem = os.totalmem();
      const usedMem = totalMem - os.freemem();

      const usedGB = (usedMem / 1024 ** 3).toFixed(1);
      const totalGB = (totalMem / 1024 ** 3).toFixed(1);
      const ramPercent = Math.round(
        (usedMem / totalMem) * 100
      );

      // System information
      const system = `${os.platform()} ${os.arch()}`;
      const cores = os.cpus().length;
      const nodeVersion = process.version;

      // Command count
      const commandsDir = __dirname;
      let commandCount = 0;

      if (fs.existsSync(commandsDir)) {
        commandCount = fs.readdirSync(commandsDir)
          .filter(file => file.endsWith(".js")).length;
      }

      // Database counts
      const database = global.GoatBot?.config?.database || {};

      const users = database.users || {};
      const threads = database.threads || {};

      const userCount = Object.keys(users).length;
      const groupCount = Object.keys(threads).filter(id => {
        return threads[id]?.threadInfo?.isGroup !== false;
      }).length;

      // Fixed bot name
      const botName = "Hinata Bɓ'z";

      const message = `
ᴜᴘᴛɪᴍᴇ ꜱᴛᴀᴛᴜꜱ
───────────────
ʙᴏᴛ ᴜᴘ : ${formatTime(botUp)}
ꜱʏꜱ ᴜᴘ : ${formatTime(sysUp)}
ꜱʏꜱᴛᴇᴍ : ${system} (${cores} ᴄᴏʀᴇꜱ)
ʀᴀᴍ    : ${usedGB}ɢʙ / ${totalGB}ɢʙ (${ramPercent}%)
ɴᴏᴅᴇ   : ${nodeVersion}
───────────────
ʙᴏᴛ    : ${botName}
ᴄᴍᴅꜱ   : ${commandCount} | ᴜꜱᴇʀꜱ: ${userCount} | ɢᴄ: ${groupCount}
───────────────
ᴘᴏᴡᴇʀᴇᴅ ʙʏ : ꜰᴀʀʜᴀɴ ᴀʙɪʀ
`;

      return api.sendMessage(message, event.threadID);

    } catch (error) {
      console.error(error);
      return api.sendMessage(
        "❌ Uptime status load failed!",
        event.threadID
      );
    }
  }
};
        
