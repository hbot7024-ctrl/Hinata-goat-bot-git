
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const DATA_FILE = path.join(__dirname, "album2-data.json");
const MEDIA_DIR = path.join(__dirname, "cache", "album2");

const CATEGORIES = {
  "1": { key: "hot", name: "𝐇𝐎𝐓 🥵" },
  "2": { key: "romantic", name: "𝐑𝐎𝐌𝐀𝐍𝐓𝐈𝐂 💋" },
  "3": { key: "segs", name: "𝐒𝐄𝐆𝐒 🫦🥵" },
  "4": { key: "dance", name: "𝐃𝐀𝐍𝐂𝐄 😘💋" }
};

const categoryKeys = ["hot", "romantic", "segs", "dance"];

const fancyNum = n =>
  String(n).replace(/[0-9]/g, d =>
    String.fromCodePoint(0x1D7EC + Number(d))
  );

async function loadData() {
  await fs.ensureDir(MEDIA_DIR);

  if (!await fs.pathExists(DATA_FILE)) {
    await fs.writeJson(DATA_FILE, {
      hot: [],
      romantic: [],
      segs: [],
      dance: []
    }, { spaces: 2 });
  }

  const data = await fs.readJson(DATA_FILE);

  for (const key of categoryKeys) {
    if (!Array.isArray(data[key])) data[key] = [];
  }

  return data;
}

async function saveData(data) {
  await fs.writeJson(DATA_FILE, data, { spaces: 2 });
}

function getCategory(input) {
  const key = input.toLowerCase();
  return categoryKeys.includes(key) ? key : null;
}

async function addVideo({ message, event, category }) {
  const key = getCategory(category);

  if (!key) return message.reply("❌ Invalid category!");

  const attachments = event.messageReply?.attachments || [];

  const video = attachments.find(
    item => item.type === "video" ||
    (item.mimeType || item.contentType || "").startsWith("video/")
  );

  if (!video || !video.url) {
    return message.reply(
      "❌ Please reply to a video with category add!"
    );
  }

  const wait = await message.reply("⏳ 𝐒𝐀𝐕𝐈𝐍𝐆 𝐕𝐈𝐃𝐄𝐎...");

  let filePath;

  try {
    const response = await axios({
      method: "GET",
      url: video.url,
      responseType: "stream",
      timeout: 60000,
      maxContentLength: 50 * 1024 * 1024,
      maxBodyLength: 50 * 1024 * 1024
    });

    const contentType = response.headers["content-type"] || "";

    if (!contentType.startsWith("video/")) {
      response.data.destroy();
      throw new Error("Attachment is not a video");
    }

    const fileName = `${key}_${Date.now()}.mp4`;
    filePath = path.join(MEDIA_DIR, fileName);

    const writer = fs.createWriteStream(filePath);

    await new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on("finish", resolve);
      writer.on("error", reject);
      response.data.on("error", reject);
    });

    const data = await loadData();

    data[key].push({
      file: fileName,
      addedBy: event.senderID,
      addedAt: new Date().toISOString()
    });

    await saveData(data);

    message.unsend(wait.messageID).catch(() => {});

    return message.reply(
      `╭━━━〔 ✨ 𝐀𝐋𝐁𝐔𝐌 𝟐 〕━━━╮\n\n` +
      `✅ 𝐕𝐈𝐃𝐄𝐎 𝐀𝐃𝐃𝐄𝐃!\n\n` +
      `📂 Category: ${CATEGORIES[categoryKeys.indexOf(key) + 1].name}\n` +
      `🎬 Total Videos: ${data[key].length}\n\n` +
      `╰━━━━━━━━━━━━━━━━━━╯`
    );

  } catch (err) {
    console.error("Album2 Add Error:", err);

    if (filePath && await fs.pathExists(filePath)) {
      await fs.remove(filePath);
    }

    message.unsend(wait.messageID).catch(() => {});
    return message.reply("❌ Video save failed!");
  }
}

async function showCategory({ message, key, author }) {
  const data = await loadData();
  const videos = data[key] || [];

  const category = Object.values(CATEGORIES).find(
    item => item.key === key
  );

  if (!videos.length) {
    return message.reply(
      `❌ ${category.name}\n\nNo videos available!`
    );
  }

  const menu =
    `╭━━━〔 ${category.name} 〕━━━╮\n\n` +
    `🎬 Total Videos: ${videos.length}\n\n` +
    videos.map((v, i) =>
      `➤ ${fancyNum(i + 1)}. 𝐕𝐢𝐝𝐞𝐨`
    ).join("\n") +
    `\n\n↩️ Reply with video number\n` +
    `╰━━━━━━━━━━━━━━━━━━╯`;

  return message.reply(menu, (err, info) => {
    if (err || !info) return;

    global.GoatBot.onReply.set(info.messageID, {
      commandName: "album2",
      type: "videos",
      author,
      key,
      messageID: info.messageID
    });
  });
}

module.exports = {
  config: {
    name: "album2",
    aliases: ["alb2"],
    version: "1.0.0",
    author: "FARHAN ABIR",
    role: 0,
    category: "MEDIA",
    shortDescription: "Permanent video album",
    guide: "{p}album2"
  },

  onStart: async function ({ message, event, args }) {
    await fs.ensureDir(MEDIA_DIR);

    // Alternative: reply to video with album2 add hot
    if (
      args[0]?.toLowerCase() === "add" &&
      args[1]
    ) {
      return addVideo({
        message,
        event,
        category: args[1]
      });
    }

    const data = await loadData();

    const menu =
      `✨ ─── ✦ 𝐀𝐋𝐁𝐔𝐌 𝟐 ✦ ─── ✨\n\n` +
      `╭━━━〔 𝐂𝐀𝐓𝐄𝐆𝐎𝐑𝐘 〕━━━╮\n\n` +
      `➤ ① 𝐇𝐎𝐓 🥵  [${data.hot.length}]\n\n` +
      `➤ ② 𝐑𝐎𝐌𝐀𝐍𝐓𝐈𝐂 💋 [${data.romantic.length}]\n\n` +
      `➤ ③ 𝐒𝐄𝐆𝐒 🫦🥵 [${data.segs.length}]\n\n` +
      `➤ ④ 𝐃𝐀𝐍𝐂𝐄 😘💋 [${data.dance.length}]\n\n` +
      `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
      `↩️ 𝐑𝐄𝐏𝐋𝐘 𝐖𝐈𝐓𝐇 𝟏 / 𝟐 / 𝟑 / 𝟒\n\n` +
      `✦ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐅𝐀𝐑𝐇𝐀𝐍 𝐀𝐁𝐈𝐑 ✦`;

    return message.reply(menu, (err, info) => {
      if (err || !info) return;

      global.GoatBot.onReply.set(info.messageID, {
        commandName: "album2",
        type: "menu",
        author: event.senderID,
        messageID: info.messageID
      });
    });
  },

  // Reply to a video with: hot add / romantic add / dance add
  onChat: async function ({ message, event }) {
    if (!event.body || !event.messageReply) return;

    const match = event.body.trim().match(
      /^(hot|romantic|segs|dance)\s+add$/i
    );

    if (!match) return;

    return addVideo({
      message,
      event,
      category: match[1]
    });
  },

  onReply: async function ({ message, event, Reply }) {
    if (event.senderID !== Reply.author) return;

    const input = event.body.trim();

    if (Reply.type === "menu") {
      const category = CATEGORIES[input];

      if (!category) {
        return message.reply("❌ Invalid selection! Reply 1 / 2 / 3 / 4");
      }

      message.unsend(Reply.messageID).catch(() => {});

      return showCategory({
        message,
        key: category.key,
        author: event.senderID
      });
    }

    if (Reply.type === "videos") {
      const index = parseInt(input, 10) - 1;

      const data = await loadData();
      const videos = data[Reply.key] || [];

      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= videos.length
      ) {
        return message.reply("❌ Invalid video number!");
      }

      const video = videos[index];
      const filePath = path.join(MEDIA_DIR, video.file);

      if (!await fs.pathExists(filePath)) {
        return message.reply("❌ Video file not found!");
      }

      const category = Object.values(CATEGORIES).find(
        item => item.key === Reply.key
      );

      return message.reply({
        body:
          `╭━━━〔 🎬 𝐀𝐋𝐁𝐔𝐌 𝟐 〕━━━╮\n\n` +
          `💎 ${category.name}\n` +
          `🎥 Video ${index + 1}\n\n` +
          `╰━━━━━━━━━━━━━━━━━━╯`,
        attachment: fs.createReadStream(filePath)
      });
    }
  }
};
      
