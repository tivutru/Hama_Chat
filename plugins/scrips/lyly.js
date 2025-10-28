const axios = require("axios");
const fs = require("fs");
const path = require("path");

module.exports.config = {
  name: "lyly",
  version: "2.1.3",
  hasPermission: 0,
  credits: "Hoàng Quân + Fix by ChatGPT",
  description: "Trợ lý ảo Lyly dùng Wit.ai + ChatGPT (OpenRouter) + hỗ trợ mở nhạc",
  commandCategory: "AI",
  usages: "[nội dung]",
  cooldowns: 2
};

const WIT_TOKEN = "Bearer 4IFJOADHDATKB2SLOTXEJWX4H246TYRR";
const OPENROUTER_TOKEN = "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";
const CHAT_API = "https://openrouter.ai/api/v1/chat/completions";
const searchResults = {}; 
const BASE_API = "http://localhost:8888/soundcloud"; 

async function getIntent(text) {
  try {
    if (!text || text.trim().length === 0) return "unknown";
    const res = await axios.get("https://api.wit.ai/message", {
      params: { v: "20250514", q: text },
      headers: { Authorization: WIT_TOKEN }
    });
    return res.data.intents?.[0]?.name || "unknown";
  } catch (err) {
    console.error("❌ Lỗi Wit.ai:", err.response?.data || err.message);
    return "error";
  }
}

async function askOpenRouter(prompt) {
  try {
    const res = await axios.post(
      CHAT_API,
      {
        model: "openai/gpt-3.5-turbo", // ✅ đổi sang GPT-3.5
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
        max_tokens: 500 // ✅ giới hạn để tránh vượt quota
      },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_TOKEN}`, // ✅ thêm Bearer
          "Content-Type": "application/json",
          "HTTP-Referer": "https://facebook.com/",
          "X-Title": "co-vy-chat"
        }
      }
    );

    const message = res.data?.choices?.[0]?.message?.content?.trim();
    if (!message) throw new Error("Empty response from OpenRouter");
    return message;
  } catch (err) {
    console.error("❌ Lỗi OpenRouter:", err.response?.data || err.message);
    return "Xin lỗi, Lyly đang bận chút 😔";
  }
}

function handleIntent(intent) {
  switch (intent) {
    case "greeting":
      return "𝗖𝗵𝗮̀𝗼 𝗯𝗮̣𝗻! 𝗠𝗶̀𝗻𝗵 𝗹𝗮̀ 𝗟𝘆𝗹𝘆, 𝘁𝗿𝗼̛̣ 𝗹𝘆́ 𝗮̉𝗼 đ𝗮́𝗻𝗴 𝘆𝗲̂𝘂 𝗰𝘂̉𝗮 𝗯𝗮̣𝗻 đ𝗮̂𝘆! 💖🤗";
    case "ask_weather":
      return "𝗧𝗵𝗼̛̀𝗶 𝘁𝗶𝗲̂́𝘁 𝗵𝗼̂𝗺 𝗻𝗮𝘆 𝗰𝗼́ 𝘃𝗲̉ đ𝗲̣𝗽 đ𝗮̂́𝘆! 𝗡𝗵𝘂̛𝗻𝗴 𝗯𝗮̣𝗻 𝗻𝗵𝗼̛́ 𝗸𝗶𝗲̂̉𝗺 𝘁𝗿𝗮 𝗮𝗽𝗽 𝗱𝘂̛̣ 𝗯𝗮́𝗼 𝗻𝗵𝗲́. ☀️🌤️";
    case "tell_joke":
      return "𝗠𝗼̣̂𝘁 𝗰𝗼𝗻 𝘃𝗶̣𝘁 đ𝗶 𝗾𝘂𝗮 đ𝘂̛𝗼̛̀𝗻𝗴… 𝗯𝗶̣ 𝘅𝗲 đ𝗮̣𝗽 đ𝗮̂𝗺. 𝗩𝗶̣𝘁 𝗻𝗼́𝗶: ‘𝗤𝘂𝗮́𝗰 𝘁𝗵𝗮̣̂𝘁!’ 🦆🤣";
    case "task_reminder":
      return "𝗠𝗶̀𝗻𝗵 đ𝗮̃ 𝗴𝗵𝗶 𝗻𝗵𝗼̛́ 𝘃𝗶𝗲̣̂𝗰 𝗰𝘂̉𝗮 𝗯𝗮̣𝗻 𝗿𝗼̂̀𝗶. 𝗡𝗵𝗼̛́ đ𝘂́𝗻𝗴 𝗴𝗶𝗼̛̀ 𝗻𝗵𝗮! ⏰📋";
    case "goodbye":
      return "𝗧𝗮̣𝗺 𝗯𝗶𝗲̣̂𝘁 𝗻𝗵𝗲́, 𝗰𝗼́ 𝗴𝗶̀ 𝗰𝗮̂̀𝗻 𝗰𝘂̛́ 𝗴𝗼̣𝗶 𝗟𝘆𝗹𝘆 𝗻𝗵𝗮! 👋🥰";
    case "unknown":
    case "error":
    default:
      return null;
  }
}

function solveEquation(equation) {
  equation = equation.replace(/\s+/g, "").toLowerCase();

  let matchLinear = equation.match(/^([+-]?\d*)x([+-]\d+)?=([+-]?\d+)$/);
  if (matchLinear) {
    let a = matchLinear[1];
    let b = matchLinear[2];
    let c = matchLinear[3];
    if (a === "+" || a === "" || a === undefined) a = 1;
    else if (a === "-") a = -1;
    else a = Number(a);
    b = b ? Number(b) : 0;
    c = Number(c);
    let x = (c - b) / a;
    return `Phương trình bậc nhất: ${equation}\n=> nghiệm x = ${x}`;
  }

  let matchQuad = equation.match(/^([+-]?\d*)x\^2([+-]?\d*)x([+-]?\d+)=0$/);
  if (matchQuad) {
    let a = matchQuad[1];
    let b = matchQuad[2];
    let c = matchQuad[3];
    if (a === "+" || a === "" || a === undefined) a = 1;
    else if (a === "-") a = -1;
    else a = Number(a);
    if (b === "+" || b === "" || b === undefined) b = 1;
    else if (b === "-") b = -1;
    else b = Number(b);
    c = Number(c);

    let delta = b * b - 4 * a * c;
    if (delta < 0) return `Phương trình vô nghiệm.`;
    else if (delta === 0) {
      let x = -b / (2 * a);
      return `Phương trình có nghiệm kép: x = ${x}`;
    } else {
      let x1 = (-b + Math.sqrt(delta)) / (2 * a);
      let x2 = (-b - Math.sqrt(delta)) / (2 * a);
      return `Phương trình có 2 nghiệm phân biệt:\nx1 = ${x1}\nx2 = ${x2}`;
    }
  }

  return null;
}

module.exports.run = async function ({ api, event, args }) {
  const { threadID, messageID } = event;
  const text = args.join(" ").trim();
  if (!text) return api.sendMessage("📝 Hãy nhập nội dung bạn muốn nói với Lyly.", threadID, messageID);

  const solved = solveEquation(text);
  if (solved) return api.sendMessage(solved, threadID, messageID);

  const intent = await getIntent(text);
  const response = handleIntent(intent);

  if (response) {
    return api.sendMessage(response, threadID, messageID);
  } else {
    const reply = await askOpenRouter(text);
    return api.sendMessage(reply, threadID, messageID);
  }
};

// Giữ nguyên phần event và handleReply như bạn đang có (SoundCloud search & download)


module.exports.event = async function ({ event, api, client }) {
  const { threadID, messageID, body, senderID } = event;
  if (!body) return;

  const botID = api.getCurrentUserID();

  // ✅ Cho phép acc bot nhập lệnh, nhưng tránh phản hồi lại tin nhắn hệ thống của bot
  if (senderID === botID && !/lyly/i.test(body)) return;

  const text = body.toLowerCase().trim();

  // ✅ chỉ cần có chữ "lyly" ở bất kỳ đâu
  if (!/lyly/i.test(text)) return;

  const cleanedText = text.replace(/lyly/i, "").trim();

  // Xử lý mở nhạc
  const musicMatch = cleanedText.match(/^(mở|bật)( bài| nhạc)? (.+)$/i);
  if (musicMatch) {
    const keyword = musicMatch[3];
    try {
      const res = await axios.get(`${BASE_API}?search=${encodeURIComponent(keyword)}&limit=10`);
      const data = res.data;
      if (!data.success || !data.count || !data.results || data.results.length === 0)
        return api.sendMessage("❌ Không tìm thấy bài hát nào.", threadID, messageID);

      function formatDuration(ms) {
        const totalSec = Math.floor(ms / 1000);
        const min = Math.floor(totalSec / 60);
        const sec = totalSec % 60;
        return `${min}:${sec.toString().padStart(2, '0')}`;
      }

      if (!global.client) global.client = {};
      if (!global.client.handleReply) global.client.handleReply = [];

      let msg = "🎶 𝗗𝗔𝗡𝗛 𝗦𝗔́𝗖𝗛 𝗕𝗔̀𝗜 𝗛𝗔́𝗧 𝗧𝗜̀𝗠 𝗧𝗛𝗔̂́𝗬:\n\n";
      data.results.forEach((item, index) => {
        const title = item.dataMusic?.title || "(Không rõ tên)";
        const duration = item.dataMusic?.duration ? formatDuration(item.dataMusic.duration) : "Không rõ";
        const author = item.author?.username || "Không rõ";

        msg += `${index + 1}.⏱ Thời lượng: ${duration}\n${title}\n   👤 ${author}\n\n`;
      });
      msg += "📩 Reply số tương ứng để tải bài hát.";

      searchResults[threadID] = data.results;

      return api.sendMessage(msg, threadID, (err, info) => {
        client.handleReply.push({
          name: module.exports.config.name,
          messageID: info.messageID,
          threadID,
          author: event.senderID,
          type: "download"
        });
      });
    } catch (err) {
      console.error("[SoundCloud Search Error]", err);
      api.sendMessage("❌ Lỗi khi tìm kiếm bài hát!", threadID, messageID);
    }
    return;
  }

  // Xử lý NLP
  const intent = await getIntent(cleanedText);
  const response = handleIntent(intent);
  if (response) return api.sendMessage(response, threadID, messageID);
  const reply = await askOpenRouter(cleanedText);
  return api.sendMessage(reply, threadID, messageID);
};

module.exports.handleReply = async function ({ api, event, handleReply }) {
  const { threadID, messageID, senderID, body } = event;
  if (handleReply.author !== senderID) return;

  const index = parseInt(body) - 1;
  const list = searchResults[threadID];
  if (isNaN(index) || index < 0 || index >= (list?.length || 0)) {
    return api.sendMessage("❌ Số bạn chọn không hợp lệ!", threadID, messageID);
  }

  const song = list[index];
  delete searchResults[threadID];

  api.sendMessage(`🔄 Đang tải: ${song.dataMusic.title}`, threadID);

  try {
    const res = await axios.get(`${BASE_API}?url=${encodeURIComponent(song.dataMusic.permalink_url)}`);
    const streamLink = res.data?.dataMusic?.linkDownload?.[0]?.url;

    if (!streamLink) return api.sendMessage("❌ Không lấy được link tải bài hát!", threadID);

    const filePath = path.join(__dirname, "cache", `${Date.now()}.mp3`);
    const writer = fs.createWriteStream(filePath);

    const response = await axios({
      method: "get",
      url: streamLink,
      responseType: "stream"
    });

    response.data.pipe(writer);
    writer.on("finish", () => {
      api.sendMessage(
        {
          body: `✅ 𝗧𝗮̉𝗶 𝘅𝘂𝗼̂́𝗻𝗴 𝘁𝗵𝗮̀𝗻𝗵 𝗰𝗼̂𝗻𝗴:\n🎵 ${song.dataMusic.title}`,
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        () => fs.unlinkSync(filePath),
        messageID
      );
    });
    writer.on("error", () => {
      api.sendMessage("❌ Lỗi khi tải bài hát!", threadID, messageID);
    });
  } catch (e) {
    console.error("[Download Error]", e);
    api.sendMessage("❌ Lỗi khi tải bài hát!", threadID, messageID);
  }
};
