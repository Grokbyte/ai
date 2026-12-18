import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import config from '../config.js';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import FormData from 'form-data';
import { Readable } from 'stream';
import googleTTS from 'google-tts-api';
import { getBuffer, getGroupAdmins, getRandom, h2k, isUrl, Json, runtime, sleep, fetchJson } from '../lib/functions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==================== SURAH COMMAND ====================
cmd({
    pattern: "surah",
    desc: "Play Quran surah audio by number (1-114)",
    category: "download",
    react: "📖",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    try {
        if (!q) return await reply("📖 Please provide a surah number!\n\nExample: .surah 1");
        const surahNumber = parseInt(q);
        if (isNaN(surahNumber) || surahNumber < 1 || surahNumber > 114) {
            return await reply("❌ Invalid surah number! Use 1-114");
        }
        const audioUrl = `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahNumber}.mp3`;
        const response = await axios({ method: 'GET', url: audioUrl, responseType: 'stream' });
        const stream = response.data;
        stream._readableState = stream._readableState || {};
        stream.url = audioUrl;
        await conn.sendMessage(from, {
            document: stream,
            mimetype: "audio/mpeg",
            fileName: `SURAH-${surahNumber}.mp3`
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (e) {
        console.error("Error in .surah command:", e);
        await reply("❌ Error occurred, please try again!");
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
    }
});


// ==================== PRAYTIME COMMAND ====================
cmd({
    pattern: "praytime",
    alias: ["prayertimes", "prayertime", "ptime"],
    react: "✅",
    desc: "Get the prayer times, weather, and location for the city.",
    category: "utility",
    filename: __filename,
}, async (conn, mek, m, { from, args, reply }) => {
    try {
        const city = args.length > 0 ? args.join(" ") : "bhakkar";
        const apiUrl = `https://api.nexoracle.com/islamic/prayer-times?city=${city}`;
        const response = await fetch(apiUrl);
        if (!response.ok) {
            return reply('Error fetching prayer times!');
        }
        const data = await response.json();
        if (data.status !== 200) {
            return reply('Failed to get prayer times. Please try again later.');
        }
        const prayerTimes = data.result.items[0];
        const weather = data.result.today_weather;
        const location = data.result.city;
        let dec = `*Prayer Times for ${location}, ${data.result.state}*\n\n`;
        dec += `📍 *Location*: ${location}, ${data.result.state}, ${data.result.country}\n`;
        dec += `🕌 *Method*: ${data.result.prayer_method_name}\n\n`;
        dec += `🌅 *Fajr*: ${prayerTimes.fajr}\n`;
        dec += `🌄 *Shurooq*: ${prayerTimes.shurooq}\n`;
        dec += `☀️ *Dhuhr*: ${prayerTimes.dhuhr}\n`;
        dec += `🌇 *Asr*: ${prayerTimes.asr}\n`;
        dec += `🌆 *Maghrib*: ${prayerTimes.maghrib}\n`;
        dec += `🌃 *Isha*: ${prayerTimes.isha}\n\n`;
        dec += `🧭 *Qibla Direction*: ${data.result.qibla_direction}°\n`;
        const temperature = weather.temperature !== null ? `${weather.temperature}°C` : 'Data not available';
        dec += `🌡️ *Temperature*: ${temperature}\n`;
        await conn.sendMessage(from, {
            image: { url: `https://files.catbox.moe/8fy6up.jpg` },
            caption: dec,
            contextInfo: {
                mentionedJid: [m.sender],
                forwardingScore: 999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363425151176864@newsletter',
                    newsletterName: 'JawadTechX',
                    serverMessageId: 143
                }
            }
        }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply('*Error occurred while fetching prayer times and weather.*');
    }
});

// ==================== PRIVACY COMMAND ====================
cmd({
    pattern: "privacy",
    alias: ["privacymenu"],
    desc: "Privacy settings menu",
    category: "setting",
    react: "🔐",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let privacyMenu = `╭━━〔 *Privacy Settings* 〕━━┈⊷
┃◈╭─────────────·๏
┃◈┃• blocklist - View blocked users
┃◈┃• getbio - Get user's bio
┃◈┃• setppall - Set profile pic privacy
┃◈┃• setonline - Set online privacy
┃◈┃• setpp - Change bot's profile pic
┃◈┃• setmyname - Change bot's name
┃◈┃• updatebio - Change bot's bio
┃◈┃• groupsprivacy - Set group add privacy
┃◈┃• getprivacy - View current privacy settings
┃◈┃• getpp - Get user's profile picture
┃◈┃
┃◈┃*Options for privacy commands:*
┃◈┃• all - Everyone
┃◈┃• contacts - My contacts only
┃◈┃• contact_blacklist - Contacts except blocked
┃◈┃• none - Nobody
┃◈┃• match_last_seen - Match last seen
┃◈└───────────┈⊷
╰──────────────┈⊷
*Note:* Most commands are owner-only`;
        await conn.sendMessage(from, {
            image: { url: `https://files.catbox.moe/7zfdcq.jpg` },
            caption: privacyMenu,
            contextInfo: {
                mentionedJid: [m.sender],
                forwardingScore: 999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363425151176864@newsletter',
                    newsletterName: "Privacy Settings",
                    serverMessageId: 143
                }
            }
        }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`Error: ${e.message}`);
    }
});

// ==================== BLOCKLIST COMMAND ====================
cmd({
    pattern: "blocklist",
    desc: "View the list of blocked users.",
    category: "setting",
    react: "📋",
    filename: __filename
}, async (conn, mek, m, { from, isCreator, reply }) => {
    if (!isCreator) return reply("*📛 You are not the owner!*");
    try {
        const blockedUsers = await conn.fetchBlocklist();
        if (blockedUsers.length === 0) {
            return reply("📋 Your block list is empty.");
        }
        const list = blockedUsers.map((user, i) => `🚧 BLOCKED ${user.split('@')[0]}`).join('\n');
        const count = blockedUsers.length;
        reply(`📋 Blocked Users (${count}):\n\n${list}`);
    } catch (err) {
        console.error(err);
        reply(`❌ Failed to fetch block list: ${err.message}`);
    }
});

// ==================== GETBIO COMMAND ====================
cmd({
    pattern: "getbio",
    desc: "Displays the user's bio.",
    category: "setting",
    filename: __filename,
}, async (conn, mek, m, { args, reply }) => {
    try {
        const jid = args[0] || mek.key.remoteJid;
        const about = await conn.fetchStatus?.(jid);
        if (!about) return reply("No bio found.");
        return reply(`User Bio:\n\n${about.status}`);
    } catch (error) {
        console.error("Error in bio command:", error);
        reply("No bio found.");
    }
});

// ==================== SETPPALL COMMAND ====================
cmd({
    pattern: "setppall",
    desc: "Update Profile Picture Privacy",
    category: "setting",
    react: "🔐",
    filename: __filename
}, async (conn, mek, m, { args, isCreator, reply }) => {
    if (!isCreator) return reply("❌ You are not the owner!");
    try {
        const value = args[0] || 'all';
        const validValues = ['all', 'contacts', 'contact_blacklist', 'none'];
        if (!validValues.includes(value)) {
            return reply("❌ Invalid option. Valid options are: 'all', 'contacts', 'contact_blacklist', 'none'.");
        }
        await conn.updateProfilePicturePrivacy(value);
        reply(`✅ Profile picture privacy updated to: ${value}`);
    } catch (e) {
        return reply(`*An error occurred while processing your request.*\n\n_Error:_ ${e.message}`);
    }
});

// ==================== SETONLINE COMMAND ====================
cmd({
    pattern: "setonline",
    desc: "Update Online Privacy",
    category: "setting",
    react: "🔐",
    filename: __filename
}, async (conn, mek, m, { args, isCreator, reply }) => {
    if (!isCreator) return reply("❌ You are not the owner!");
    try {
        const value = args[0] || 'all';
        const validValues = ['all', 'match_last_seen'];
        if (!validValues.includes(value)) {
            return reply("❌ Invalid option. Valid options are: 'all', 'match_last_seen'.");
        }
        await conn.updateOnlinePrivacy(value);
        reply(`✅ Online privacy updated to: ${value}`);
    } catch (e) {
        return reply(`*An error occurred while processing your request.*\n\n_Error:_ ${e.message}`);
    }
});

// ==================== SETNAME COMMAND ====================
cmd({
    pattern: "setname",
    desc: "Set your WhatsApp display name.",
    category: "setting",
    react: "👄",
    filename: __filename
}, async (conn, mek, m, { isCreator, reply, args }) => {
    if (!isCreator) return reply("❌ You are not the owner!");
    const displayName = args.join(" ");
    if (!displayName) return reply("❌ Please provide a display name.");
    try {
        await conn.updateProfileName(displayName);
        reply(`✅ Your display name has been set to: ${displayName}`);
    } catch (err) {
        console.error(err);
        reply("❌ Failed to set your display name.");
    }
});

// ==================== UPDATEBIO COMMAND ====================
cmd({
    pattern: "updatebio",
    react: "🥏",
    desc: "Change the Bot number Bio.",
    category: "setting",
    use: '.updatebio',
    filename: __filename
}, async (conn, mek, m, { from, q, isCreator, reply }) => {
    try {
        if (!isCreator) return reply('🚫 *You must be an Owner to use this command*');
        if (!q) return reply('❓ *Enter the New Bio*');
        if (q.length > 139) return reply('❗ *Sorry! Character limit exceeded*');
        await conn.updateProfileStatus(q);
        await conn.sendMessage(from, { text: "✔️ *New Bio Added Successfully*" }, { quoted: mek });
    } catch (e) {
        reply('🚫 *An error occurred!*\n\n' + e);
        console.log(e);
    }
});

// ==================== GROUPSPRIVACY COMMAND ====================
cmd({
    pattern: "groupsprivacy",
    desc: "Update Group Add Privacy",
    category: "setting",
    react: "🔐",
    filename: __filename
}, async (conn, mek, m, { args, isCreator, reply }) => {
    if (!isCreator) return reply("❌ You are not the owner!");
    try {
        const value = args[0] || 'all';
        const validValues = ['all', 'contacts', 'contact_blacklist', 'none'];
        if (!validValues.includes(value)) {
            return reply("❌ Invalid option. Valid options are: 'all', 'contacts', 'contact_blacklist', 'none'.");
        }
        await conn.updateGroupsAddPrivacy(value);
        reply(`✅ Group add privacy updated to: ${value}`);
    } catch (e) {
        return reply(`*An error occurred while processing your request.*\n\n_Error:_ ${e.message}`);
    }
});

// ==================== GETPRIVACY COMMAND ====================
cmd({
    pattern: "getprivacy",
    desc: "Get the bot Number Privacy Setting Updates.",
    category: "setting",
    use: '.getprivacy',
    filename: __filename
}, async (conn, mek, m, { from, isCreator, reply }) => {
    try {
        if (!isCreator) return reply('🚫 *You must be an Owner to use this command*');
        const duka = await conn.fetchPrivacySettings?.(true);
        if (!duka) return reply('🚫 *Failed to fetch privacy settings*');
        let puka = `
╭───「 𝙿𝚁𝙸𝚅𝙰𝙲𝚈  」───◆  
│ ∘ 𝚁𝚎𝚊𝚍 𝚁𝚎𝚌𝚎𝚒𝚙𝚝: ${duka.readreceipts}  
│ ∘ 𝙿𝚛𝚘𝚏𝚒𝚕𝚎 𝙿𝚒𝚌𝚝𝚞𝚛𝚎: ${duka.profile}  
│ ∘ 𝚂𝚝𝚊𝚝𝚞𝚜: ${duka.status}  
│ ∘ 𝙾𝚗𝚕𝚒𝚗𝚎: ${duka.online}  
│ ∘ 𝙻𝚊𝚜𝚝 𝚂𝚎𝚎𝚗: ${duka.last}  
│ ∘ 𝙶𝚛𝚘𝚞𝚙 𝙿𝚛𝚒𝚟𝚊𝚌𝚢: ${duka.groupadd}  
│ ∘ 𝙲𝚊𝚕𝚕 𝙿𝚛𝚒𝚟𝚊𝚌𝚢: ${duka.calladd}  
╰────────────────────`;
        await conn.sendMessage(from, { text: puka }, { quoted: mek });
    } catch (e) {
        reply('🚫 *An error occurred!*\n\n' + e);
        console.log(e);
    }
});

// ==================== CAPTION COMMAND ====================
cmd({
    pattern: "caption",
    alias: ["cap", "recaption", "c"],
    react: '✏️',
    desc: "Add or change caption of media/document",
    category: "utility",
    filename: __filename
}, async (client, message, match, { from }) => {
    try {
        if (!message.quoted) {
            return await client.sendMessage(from, {
                text: "*🍁 Please reply to a media message (image/video/document) to add caption!*\n\n*Usage:*\n- Reply to media with .caption [your text]\n- Or just .caption [text] to add caption to previous media"
            }, { quoted: message });
        }
        const quotedMsg = message.quoted;
        if (!quotedMsg || !quotedMsg.download) {
            return await client.sendMessage(from, {
                text: "❌ The quoted message is not valid media"
            }, { quoted: message });
        }
        const buffer = await quotedMsg.download();
        const mtype = quotedMsg.mtype;
        const cmdText = message.body.split(' ')[0].toLowerCase();
        const newCaption = message.body.slice(cmdText.length).trim();
        if (!buffer) {
            return await client.sendMessage(from, {
                text: "❌ Failed to download the media"
            }, { quoted: message });
        }
        const messageContent = {
            caption: newCaption,
            mimetype: quotedMsg.mimetype
        };
        switch (mtype) {
            case "imageMessage":
                messageContent.image = buffer;
                messageContent.mimetype = messageContent.mimetype || "image/jpeg";
                break;
            case "videoMessage":
                messageContent.video = buffer;
                messageContent.mimetype = messageContent.mimetype || "video/mp4";
                break;
            case "documentMessage":
                messageContent.document = buffer;
                messageContent.mimetype = messageContent.mimetype || "application/octet-stream";
                break;
            case "audioMessage":
                messageContent.audio = buffer;
                messageContent.mimetype = messageContent.mimetype || "audio/mp4";
                messageContent.ptt = quotedMsg.ptt || false;
                break;
            default:
                return await client.sendMessage(from, {
                    text: "❌ Only image, video, document and audio messages can be recaptioned"
                }, { quoted: message });
        }
        await client.sendMessage(from, messageContent, { quoted: message });
    } catch (error) {
        console.error("Caption Error:", error);
        await client.sendMessage(from, {
            text: "❌ Error adding caption:\n" + (error.message || error.toString())
        }, { quoted: message });
    }
});

// ==================== REPEAT COMMAND ====================
cmd({
    pattern: "repeat",
    alias: ["rp", "rpm"],
    desc: "Repeat a message a specified number of times.",
    category: "fun",
    filename: __filename
}, async (conn, m, store, { args, reply, from }) => {
    try {
        if (!args[0]) {
            return reply("✳️ Use this command like:\n*Example:* .repeat 10,I love you");
        }
        const [countStr, ...messageParts] = args.join(" ").split(",");
        const count = parseInt(countStr.trim());
        const message = messageParts.join(",").trim();
        if (isNaN(count) || count <= 0 || count > 300) {
            return reply("❎ Please specify a valid number between 1 and 300.");
        }
        if (!message) {
            return reply("❎ Please provide a message to repeat.");
        }
        reply(`🔁 Sending "${message}" ${count} times...`);
        for (let i = 0; i < count; i++) {
            await conn.sendMessage(from, { text: message }, { quoted: m });
            await sleep(1000);
        }
    } catch (error) {
        console.error("❌ Error in repeat command:", error);
        reply("❎ An error occurred while processing your request.");
    }
});

// ==================== SREPO COMMAND ====================
cmd({
    pattern: "srepo",
    desc: "Fetch information about a GitHub repository.",
    category: "other",
    react: "🍃",
    filename: __filename
}, async (conn, m, store, { from, args, reply }) => {
    try {
        const repoName = args.join(" ");
        if (!repoName) {
            return reply("❌ Please provide a GitHub repository in the format 📌 `owner/repo`.");
        }
        const apiUrl = `https://api.github.com/repos/${repoName}`;
        const { data } = await axios.get(apiUrl);
        let responseMsg = `📁 *GitHub Repository Info* 📁\n\n`;
        responseMsg += `📌 *Name*: ${data.name}\n`;
        responseMsg += `🔗 *URL*: ${data.html_url}\n`;
        responseMsg += `📝 *Description*: ${data.description || "No description"}\n`;
        responseMsg += `⭐ *Stars*: ${data.stargazers_count}\n`;
        responseMsg += `🍴 *Forks*: ${data.forks_count}\n`;
        responseMsg += `👤 *Owner*: ${data.owner.login}\n`;
        responseMsg += `📅 *Created At*: ${new Date(data.created_at).toLocaleDateString()}\n`;
        responseMsg += `\n> *© Powered by JawadTechX*`;
        await conn.sendMessage(from, { text: responseMsg }, { quoted: m });
    } catch (error) {
        console.error("GitHub API Error:", error);
        reply(`❌ Error fetching repository data: ${error.response?.data?.message || error.message}`);
    }
});

// ==================== TTS COMMAND ====================
cmd({
    pattern: "tts",
    desc: "Convert text to speech",
    category: "download",
    react: "💀",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    try {
        if (!q) return reply("Need some text.");
        const url = googleTTS.getAudioUrl(q, {
            lang: 'hi-IN',
            slow: false,
            host: 'https://translate.google.com',
        });
        await conn.sendMessage(from, {
            audio: { url: url },
            mimetype: 'audio/mpeg',
            ptt: false
        }, { quoted: mek });
    } catch (a) {
        reply(`${a}`);
    }
});

// ==================== UGUU UPLOAD HELPER ====================
async function uploadToUguu(buffer, mimeType) {
    let extension = '';
    if (mimeType.includes('image/jpeg')) extension = '.jpg';
    else if (mimeType.includes('image/png')) extension = '.png';
    else if (mimeType.includes('image/webp')) extension = '.webp';
    else extension = '.jpg';

    const fileName = `image${extension}`;
    const form = new FormData();
    form.append('files[]', buffer, fileName);

    const response = await axios.post("https://uguu.se/upload", form, {
        headers: {
            ...form.getHeaders(),
            "User-Agent": "Mozilla/5.0 (Linux; Android 10; Mobile)"
        },
        timeout: 60000
    });

    let imageUrl = null;
    if (response.data && response.data.files && response.data.files[0]) {
        imageUrl = response.data.files[0].url;
    }
    if (!imageUrl) {
        throw new Error("Failed to upload image to Uguu");
    }
    return imageUrl;
}

// ==================== PROCESS IMAGE HELPER ====================
async function processImageCommand(conn, mek, m, from, reply, resolusi, commandName) {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/upscale?url=${encodedUrl}&resolusi=${resolusi}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: `*✅ Image ${commandName} (Resolution ${resolusi})*\n> *🚀 Powered by JAWAD-MD*`
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error(`Error in ${commandName}:`, e);
        reply(`❌ Error: ${e.message}`);
    }
}

// ==================== UPSCALE1 COMMAND ====================
cmd({
    pattern: "upscale1",
    alias: ["hd1"],
    desc: "Upscale image with resolution 1",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 1, "Upscaled");
});

// ==================== UPSCALE2 COMMAND ====================
cmd({
    pattern: "upscale2",
    alias: ["hd2"],
    desc: "Upscale image with resolution 2",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 2, "Upscaled");
});

// ==================== UPSCALE3 COMMAND ====================
cmd({
    pattern: "upscale3",
    alias: ["hd3"],
    desc: "Upscale image with resolution 3",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 3, "Upscaled");
});

// ==================== UPSCALE4 COMMAND ====================
cmd({
    pattern: "upscale4",
    alias: ["hd4"],
    desc: "Upscale image with resolution 4",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 4, "Upscaled");
});

// ==================== UPSCALE5 COMMAND ====================
cmd({
    pattern: "upscale5",
    alias: ["hd5"],
    desc: "Upscale image with resolution 5",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 5, "Upscaled");
});

// ==================== UPSCALE6 COMMAND ====================
cmd({
    pattern: "upscale6",
    alias: ["hd6"],
    desc: "Upscale image with resolution 6",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 6, "Upscaled");
});

// ==================== UPSCALE7 COMMAND ====================
cmd({
    pattern: "upscale7",
    alias: ["hd7"],
    desc: "Upscale image with resolution 7",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 7, "Upscaled");
});

// ==================== UPSCALE8 COMMAND ====================
cmd({
    pattern: "upscale8",
    alias: ["hd8"],
    desc: "Upscale image with resolution 8",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 8, "Upscaled");
});

// ==================== UPSCALE9 COMMAND ====================
cmd({
    pattern: "upscale9",
    alias: ["hd9"],
    desc: "Upscale image with resolution 9",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 9, "Upscaled");
});

// ==================== UPSCALE10 COMMAND ====================
cmd({
    pattern: "upscale10",
    alias: ["hd10"],
    desc: "Upscale image with resolution 10",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 10, "Upscaled");
});

// ==================== UPSCALE11 COMMAND ====================
cmd({
    pattern: "upscale11",
    alias: ["hd11"],
    desc: "Upscale image with resolution 11",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 11, "Upscaled");
});

// ==================== UPSCALE12 COMMAND ====================
cmd({
    pattern: "upscale12",
    alias: ["hd12"],
    desc: "Upscale image with resolution 12",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 12, "Upscaled");
});

// ==================== UPSCALE13 COMMAND ====================
cmd({
    pattern: "upscale13",
    alias: ["hd13"],
    desc: "Upscale image with resolution 13",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 13, "Upscaled");
});

// ==================== UPSCALE14 COMMAND ====================
cmd({
    pattern: "upscale14",
    alias: ["hd14"],
    desc: "Upscale image with resolution 14",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 14, "Upscaled");
});

// ==================== UPSCALE15 COMMAND ====================
cmd({
    pattern: "upscale15",
    alias: ["hd15"],
    desc: "Upscale image with resolution 15",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 15, "Upscaled");
});

// ==================== UPSCALE16 COMMAND ====================
cmd({
    pattern: "upscale16",
    alias: ["hd16"],
    desc: "Upscale image with resolution 16",
    category: "tools",
    react: "🔼",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    await processImageCommand(conn, mek, m, from, reply, 16, "Upscaled");
});

// ==================== UNBLUR COMMAND ====================
cmd({
    pattern: "unblur",
    alias: ["sharpen"],
    desc: "Remove blur from image",
    category: "tools",
    react: "✨",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/unblur?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Unblurred Successfully*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Unblur Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== BLUR COMMAND ====================
cmd({
    pattern: "blurface",
    alias: ["blur"],
    desc: "Apply blur effect to image",
    category: "tools",
    react: "🌫️",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/blurface?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Blur Effect Applied*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Blur Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== REMOVEBG COMMAND ====================
cmd({
    pattern: "removebg",
    alias: ["nobg1", "rmbg1"],
    desc: "Remove background from image (v1)",
    category: "tools",
    react: "🎨",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/removebg?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Background Removed (v1)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('RemoveBG Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== REMOVEBG2 COMMAND ====================
cmd({
    pattern: "removebg2",
    alias: ["nobg2", "rmbg2"],
    desc: "Remove background from image (v2)",
    category: "tools",
    react: "🎨",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/v1/removebg?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Background Removed (v2)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('RemoveBG2 Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== REMINI COMMAND ====================
cmd({
    pattern: "remini",
    alias: ["enhance2", "hd2"],
    desc: "Enhance image quality using Remini",
    category: "tools",
    react: "🌟",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/remini?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Enhanced with Remini*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Remini Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== ENHANCE1 COMMAND ====================
cmd({
    pattern: "enhance1",
    alias: ["enh1"],
    desc: "Enhance image with resolution 1",
    category: "tools",
    react: "🔆",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/enhancer?url=${encodedUrl}&resolusi=1`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Enhanced (Resolution 1)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Enhance1 Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== ENHANCE4 COMMAND ====================
cmd({
    pattern: "enhance4",
    alias: ["enh4"],
    desc: "Enhance image with resolution 4",
    category: "tools",
    react: "🔆",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/enhancer?url=${encodedUrl}&resolusi=4`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Enhanced (Resolution 4)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Enhance4 Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== ENHANCE8 COMMAND ====================
cmd({
    pattern: "enhance8",
    alias: ["enh8"],
    desc: "Enhance image with resolution 8",
    category: "tools",
    react: "🔆",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/enhancer?url=${encodedUrl}&resolusi=8`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Enhanced (Resolution 8)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Enhance8 Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== ENHANCE16 COMMAND ====================
cmd({
    pattern: "enhance16",
    alias: ["enh16"],
    desc: "Enhance image with resolution 16",
    category: "tools",
    react: "🔆",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/enhancer?url=${encodedUrl}&resolusi=16`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Enhanced (Resolution 16)*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Enhance16 Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== COLORIZE COMMAND ====================
cmd({
    pattern: "colorize",
    alias: ["color", "addcolor"],
    desc: "Add color to black and white images",
    category: "tools",
    react: "🌈",
    filename: __filename,
}, async (conn, mek, m, { from, reply }) => {
    try {
        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || '';
        if (!/image/.test(mime)) return reply("📸 Please reply to an image");
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        const mediaBuffer = await q.download();
        const imageUrl = await uploadToUguu(mediaBuffer, mime);
        const encodedUrl = encodeURIComponent(imageUrl);
        const apiUrl = `https://api.nexray.web.id/tools/colorize?url=${encodedUrl}`;
        const response = await axios.get(apiUrl, { responseType: 'arraybuffer' });
        await conn.sendMessage(from, {
            image: Buffer.from(response.data),
            caption: "*✅ Image Colorized Successfully*\n> *🚀 Powered by JAWAD-MD*"
        }, { quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
    } catch (e) {
        console.error('Colorize Error:', e);
        reply(`❌ Error: ${e.message}`);
    }
});

// ==================== BOY DP URLS ====================
const boyDpUrls = {
    url1: 'https://files.catbox.moe/y1l7ed.jpg',
    url2: 'https://files.catbox.moe/4kujce.jpg',
    url3: 'https://files.catbox.moe/vrrn72.jpg',
    url4: 'https://files.catbox.moe/7w87wk.jpg',
    url5: 'https://files.catbox.moe/jf7cwz.jpg',
    url6: 'https://files.catbox.moe/gc3c1g.jpg',
    url7: 'https://files.catbox.moe/nufhim.jpg',
    url8: 'https://files.catbox.moe/yfce44.jpg',
    url9: 'https://files.catbox.moe/gdhv0h.jpg',
    url10: 'https://files.catbox.moe/ptwcm0.jpg',
    url11: 'https://files.catbox.moe/3upyka.jpg',
    url12: 'https://files.catbox.moe/erj2f8.jpg',
    url13: 'https://files.catbox.moe/g50vs5.jpg',
    url14: 'https://files.catbox.moe/1jta5y.jpg',
    url15: 'https://files.catbox.moe/siph10.jpg',
    url16: 'https://files.catbox.moe/mxlbfq.jpg',
    url17: 'https://files.catbox.moe/3aqy6x.jpg',
    url18: 'https://files.catbox.moe/0qvy21.jpg',
    url19: 'https://files.catbox.moe/szdoa0.jpg',
    url20: 'https://files.catbox.moe/3upyka.jpg',
    url21: 'https://files.catbox.moe/jadoal.jpg',
    url22: 'https://files.catbox.moe/yfce44.jpg'
};
const boyCaption = `* BOY DP*`;

// ==================== BOYDP1 COMMAND ====================
cmd({ pattern: "boydp1", desc: "Send boy DP 1", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url1 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp1:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP2 COMMAND ====================
cmd({ pattern: "boydp2", desc: "Send boy DP 2", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url2 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp2:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP3 COMMAND ====================
cmd({ pattern: "boydp3", desc: "Send boy DP 3", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url3 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp3:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP4 COMMAND ====================
cmd({ pattern: "boydp4", desc: "Send boy DP 4", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url4 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp4:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP5 COMMAND ====================
cmd({ pattern: "boydp5", desc: "Send boy DP 5", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url5 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp5:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP6 COMMAND ====================
cmd({ pattern: "boydp6", desc: "Send boy DP 6", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url6 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp6:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP7 COMMAND ====================
cmd({ pattern: "boydp7", desc: "Send boy DP 7", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url7 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp7:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP8 COMMAND ====================
cmd({ pattern: "boydp8", desc: "Send boy DP 8", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url8 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp8:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP9 COMMAND ====================
cmd({ pattern: "boydp9", desc: "Send boy DP 9", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url9 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp9:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP10 COMMAND ====================
cmd({ pattern: "boydp10", desc: "Send boy DP 10", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url10 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp10:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP11 COMMAND ====================
cmd({ pattern: "boydp11", desc: "Send boy DP 11", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url11 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp11:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP12 COMMAND ====================
cmd({ pattern: "boydp12", desc: "Send boy DP 12", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url12 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp12:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP13 COMMAND ====================
cmd({ pattern: "boydp13", desc: "Send boy DP 13", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url13 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp13:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP14 COMMAND ====================
cmd({ pattern: "boydp14", desc: "Send boy DP 14", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url14 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp14:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP15 COMMAND ====================
cmd({ pattern: "boydp15", desc: "Send boy DP 15", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url15 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp15:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP16 COMMAND ====================
cmd({ pattern: "boydp16", desc: "Send boy DP 16", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url16 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp16:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP17 COMMAND ====================
cmd({ pattern: "boydp17", desc: "Send boy DP 17", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url17 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp17:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP18 COMMAND ====================
cmd({ pattern: "boydp18", desc: "Send boy DP 18", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url18 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp18:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP19 COMMAND ====================
cmd({ pattern: "boydp19", desc: "Send boy DP 19", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url19 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp19:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP20 COMMAND ====================
cmd({ pattern: "boydp20", desc: "Send boy DP 20", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url20 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp20:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP21 COMMAND ====================
cmd({ pattern: "boydp21", desc: "Send boy DP 21", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url21 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp21:", e); await reply("Failed to send image."); }
});

// ==================== BOYDP22 COMMAND ====================
cmd({ pattern: "boydp22", desc: "Send boy DP 22", category: "fun", react: "👦", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: boyDpUrls.url22 }, mimetype: 'image/jpeg', caption: boyCaption }, { quoted: mek });
    } catch (e) { console.error("Error in boydp22:", e); await reply("Failed to send image."); }
});

// ==================== GIRL DP URLS ====================
const girlDpUrls = {
    url1: 'https://files.catbox.moe/yrv3t8.jpg',
    url2: 'https://files.catbox.moe/mgxcmh.jpg',
    url3: 'https://files.catbox.moe/57p7bs.jpg',
    url4: 'https://files.catbox.moe/ct3x5i.jpg',
    url5: 'https://files.catbox.moe/i32r8e.jpg',
    url6: 'https://files.catbox.moe/9vx3oh.jpg',
    url7: 'https://files.catbox.moe/tvy3fg.jpg',
    url8: 'https://files.catbox.moe/wt1017.jpg',
    url9: 'https://files.catbox.moe/3fklx4.jpg',
    url10: 'https://files.catbox.moe/blfy4i.jpg',
    url11: 'https://files.catbox.moe/kafz5k.jpg',
    url12: 'https://files.catbox.moe/rrb30k.jpg',
    url13: 'https://files.catbox.moe/5vb4n9.jpg',
    url14: 'https://files.catbox.moe/57p7bs.jpg',
    url15: 'https://files.catbox.moe/6f6qob.jpg',
    url16: 'https://files.catbox.moe/48itao.jpg',
    url17: 'https://files.catbox.moe/dsqk27.jpg',
    url18: 'https://files.catbox.moe/1uygix.jpg',
    url19: 'https://files.catbox.moe/80r3n0.jpg',
    url20: 'https://files.catbox.moe/ieyqak.jpg',
    url21: 'https://files.catbox.moe/c9bi22.webp',
    url22: 'https://files.catbox.moe/a0vrdt.jpg'
};
const girlCaption = `*FOR YOU*`;

function getMime(url) {
    return url.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
}

// ==================== GIRLDP1 COMMAND ====================
cmd({ pattern: "girldp1", desc: "Send girl DP 1", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url1 }, mimetype: getMime(girlDpUrls.url1), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp1:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP2 COMMAND ====================
cmd({ pattern: "girldp2", desc: "Send girl DP 2", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url2 }, mimetype: getMime(girlDpUrls.url2), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp2:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP3 COMMAND ====================
cmd({ pattern: "girldp3", desc: "Send girl DP 3", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url3 }, mimetype: getMime(girlDpUrls.url3), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp3:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP4 COMMAND ====================
cmd({ pattern: "girldp4", desc: "Send girl DP 4", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url4 }, mimetype: getMime(girlDpUrls.url4), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp4:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP5 COMMAND ====================
cmd({ pattern: "girldp5", desc: "Send girl DP 5", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url5 }, mimetype: getMime(girlDpUrls.url5), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp5:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP6 COMMAND ====================
cmd({ pattern: "girldp6", desc: "Send girl DP 6", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url6 }, mimetype: getMime(girlDpUrls.url6), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp6:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP7 COMMAND ====================
cmd({ pattern: "girldp7", desc: "Send girl DP 7", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url7 }, mimetype: getMime(girlDpUrls.url7), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp7:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP8 COMMAND ====================
cmd({ pattern: "girldp8", desc: "Send girl DP 8", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url8 }, mimetype: getMime(girlDpUrls.url8), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp8:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP9 COMMAND ====================
cmd({ pattern: "girldp9", desc: "Send girl DP 9", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url9 }, mimetype: getMime(girlDpUrls.url9), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp9:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP10 COMMAND ====================
cmd({ pattern: "girldp10", desc: "Send girl DP 10", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url10 }, mimetype: getMime(girlDpUrls.url10), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp10:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP11 COMMAND ====================
cmd({ pattern: "girldp11", desc: "Send girl DP 11", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url11 }, mimetype: getMime(girlDpUrls.url11), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp11:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP12 COMMAND ====================
cmd({ pattern: "girldp12", desc: "Send girl DP 12", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url12 }, mimetype: getMime(girlDpUrls.url12), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp12:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP13 COMMAND ====================
cmd({ pattern: "girldp13", desc: "Send girl DP 13", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url13 }, mimetype: getMime(girlDpUrls.url13), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp13:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP14 COMMAND ====================
cmd({ pattern: "girldp14", desc: "Send girl DP 14", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url14 }, mimetype: getMime(girlDpUrls.url14), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp14:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP15 COMMAND ====================
cmd({ pattern: "girldp15", desc: "Send girl DP 15", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url15 }, mimetype: getMime(girlDpUrls.url15), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp15:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP16 COMMAND ====================
cmd({ pattern: "girldp16", desc: "Send girl DP 16", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url16 }, mimetype: getMime(girlDpUrls.url16), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp16:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP17 COMMAND ====================
cmd({ pattern: "girldp17", desc: "Send girl DP 17", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url17 }, mimetype: getMime(girlDpUrls.url17), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp17:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP18 COMMAND ====================
cmd({ pattern: "girldp18", desc: "Send girl DP 18", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url18 }, mimetype: getMime(girlDpUrls.url18), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp18:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP19 COMMAND ====================
cmd({ pattern: "girldp19", desc: "Send girl DP 19", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url19 }, mimetype: getMime(girlDpUrls.url19), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp19:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP20 COMMAND ====================
cmd({ pattern: "girldp20", desc: "Send girl DP 20", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url20 }, mimetype: getMime(girlDpUrls.url20), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp20:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP21 COMMAND ====================
cmd({ pattern: "girldp21", desc: "Send girl DP 21", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url21 }, mimetype: getMime(girlDpUrls.url21), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp21:", e); await reply("Failed to send image."); }
});

// ==================== GIRLDP22 COMMAND ====================
cmd({ pattern: "girldp22", desc: "Send girl DP 22", category: "fun", react: "🌸", filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try {
        await conn.sendMessage(from, { image: { url: girlDpUrls.url22 }, mimetype: getMime(girlDpUrls.url22), caption: girlCaption }, { quoted: mek });
    } catch (e) { console.error("Error in girldp22:", e); await reply("Failed to send image."); }
});

// ==================== GPASS COMMAND ====================
cmd({
    pattern: "gpass",
    desc: "Generate a strong password.",
    category: "other",
    react: "🔐",
    filename: __filename
}, async (conn, mek, m, { from, args, reply }) => {
    try {
        const length = args[0] ? parseInt(args[0]) : 12;
        if (isNaN(length) || length < 8) {
            return reply('Please provide a valid length for the password (Minimum 08 Characters).');
        }
        const generatePassword = (len) => {
            const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+[]{}|;:,.<>?';
            let password = '';
            for (let i = 0; i < len; i++) {
                const randomIndex = crypto.randomInt(0, charset.length);
                password += charset[randomIndex];
            }
            return password;
        };
        const password = generatePassword(length);
        const message = `🔐 *Your Strong Password* 🔐\n\nPlease find your generated password below`;
        await conn.sendMessage(from, { text: message }, { quoted: mek });
        await conn.sendMessage(from, { text: password }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`❌ Error generating password🤕: ${e.message}`);
    }
});

// ==================== GETIMAGE COMMAND ====================
cmd({
    pattern: "getimage",
    alias: ["tophoto", "url2image", "urltoimage", "imagefromurl", "fetchimage"],
    desc: "Convert image URL to WhatsApp image",
    category: "utility",
    react: "🖼️",
    filename: __filename
}, async (conn, mek, m, { from, reply, text }) => {
    try {
        if (!text) return reply('Please provide an image URL\nExample: !getimage https://example.com/image.jpg');
        const imageUrl = text.trim();
        if (!imageUrl.match(/^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
            return reply('❌ Invalid image URL! Must be direct link to image (jpg/png/gif/webp)');
        }
        try {
            const response = await axios.head(imageUrl);
            if (!response.headers['content-type']?.startsWith('image/')) {
                return reply('❌ URL does not point to a valid image');
            }
        } catch (e) {
            return reply('❌ Could not access image URL. Please check the link');
        }
        await conn.sendMessage(from, {
            image: { url: imageUrl },
            caption: 'Here is your image from the URL'
        }, { quoted: mek });
    } catch (error) {
        console.error('GetImage Error:', error);
        reply('❌ Failed to process image. Error: ' + error.message);
    }
});

// ==================== OWNER COMMAND ====================
cmd({
    pattern: "owner",
    desc: "Get owner number",
    category: "main",
    react: "🎮",
    filename: __filename
}, async (conn, m, msg, { from, userConfig, botNumber }) => {
    try {
        await conn.sendMessage(from, { react: { text: "📇", key: m.key } });
        await new Promise(resolve => setTimeout(resolve, 3000));
        const ownerName = userConfig?.OWNER_NAME || config.OWNER_NAME || "Owner";
        const botName = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        const cleanNumber = botNumber.replace(/[^0-9]/g, '');
        const vcard = 'BEGIN:VCARD\n' +
            'VERSION:3.0\n' +
            `FN:${ownerName}\n` +
            `ORG:${botName} Team;\n` +
            `TEL;type=CELL;type=VOICE;waid=${cleanNumber}:${'+' + cleanNumber}\n` +
            'END:VCARD';
        await conn.sendMessage(from, {
            contacts: {
                displayName: ownerName,
                contacts: [{ vcard }]
            }
        });
        await conn.sendMessage(from, { react: { text: "✅", key: m.key } });
    } catch (e) {
        console.error("Error sending contact:", e);
        await conn.sendMessage(from, { text: `❌ Couldn't send contact:\n${e.message}` });
    }
});

// ==================== SHAYARI COMMAND ====================
cmd({
    pattern: "shayari",
    alias: ["shayar", "poetry"],
    desc: "Get a random romantic shayari",
    react: "💖",
    category: "fun",
    use: '.shayari',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = 'https://shizoapi.onrender.com/api/texts/shayari?apikey=shizo';
        const { data } = await axios.get(apiUrl);
        if (!data.result) return reply("❌ Shayari dil mein nahi aayi, phir try karo!");
        const shayariMessage = `${data.result}`.trim();
        await reply(shayariMessage);
    } catch (error) {
        console.error('Shayari Error:', error);
        reply("❌ Aaj dil mein shayari nahi hai... Kal try karna!");
    }
});

// ==================== GITCLONE COMMAND ====================
cmd({
    pattern: "gitclone",
    alias: ["git"],
    desc: "Download any public GitHub repo as ZIP",
    category: "download",
    react: "⬇️",
    filename: __filename
}, async (conn, mek, m, { args, reply }) => {
    try {
        if (!args[0]) return reply("📌 *Usage:* .git <repo_link>");
        await conn.sendMessage(m.chat, { react: { text: '⬇️', key: mek.key } });
        const url = args[0];
        const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)(?:\/|$)/i);
        if (!match) {
            await conn.sendMessage(m.chat, { react: { text: '❌', key: mek.key } });
            return reply("❌ Invalid GitHub link.");
        }
        const owner = match[1];
        const repo = match[2].replace(/\.git$/, '');
        const branches = ['main', 'master'];
        let zipData = null;
        for (const branch of branches) {
            const zipUrl = `https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`;
            try {
                const res = await axios.get(zipUrl, { responseType: 'arraybuffer' });
                zipData = res.data;
                break;
            } catch {}
        }
        if (!zipData) {
            await conn.sendMessage(m.chat, { react: { text: '❌', key: mek.key } });
            return reply("❌ Failed to download. Branch not found.");
        }
        const filePath = path.join(process.cwd(), `${repo}.zip`);
        fs.writeFileSync(filePath, zipData);
        await conn.sendMessage(m.chat, {
            document: fs.readFileSync(filePath),
            fileName: `${repo}.zip`,
            mimetype: 'application/zip'
        }, { quoted: mek });
        fs.unlinkSync(filePath);
        await conn.sendMessage(m.chat, { react: { text: '✅', key: mek.key } });
    } catch (e) {
        console.error("Git Download Error:", e);
        await conn.sendMessage(m.chat, { react: { text: '❌', key: mek.key } });
        reply("❌ Failed to download repo.");
    }
});

// ==================== GITHUBSTALK COMMAND ====================
cmd({
    pattern: "githubstalk",
    desc: "Fetch detailed GitHub user profile including profile picture.",
    category: "main",
    react: "🖥️",
    filename: __filename
}, async (conn, mek, m, { from, args, reply }) => {
    try {
        const username = args[0];
        if (!username) return reply("Please provide a GitHub username.");
        const apiUrl = `https://api.github.com/users/${username}`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        let userInfo = `👤 *Username*: ${data.name || data.login}\n🔗 *Github Url*:(${data.html_url})\n📝 *Bio*: ${data.bio || 'Not available'}\n🏙️ *Location*: ${data.location || 'Unknown'}\n📊 *Public Repos*: ${data.public_repos}\n👥 *Followers*: ${data.followers} | Following: ${data.following}\n📅 *Created At*: ${new Date(data.created_at).toDateString()}\n🔭 *Public Gists*: ${data.public_gists}\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: data.avatar_url }, caption: userInfo }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`error: ${e.response ? e.response.data.message : e.message}`);
    }
});

// ==================== GARL COMMAND ====================
cmd({
    pattern: "garl",
    alias: ["imgloli"],
    react: '😎',
    desc: "Download anime loli images.",
    category: "anime",
    use: '.loli',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.lolicon.app/setu/v2?num=1&r18=0&tag=lolicon');
        let wm = `😎 Random Garl image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.data[0].urls.original }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== WAIFU COMMAND ====================
cmd({
    pattern: "waifu",
    alias: ["imgwaifu"],
    react: '💫',
    desc: "Download anime waifu images.",
    category: "anime",
    use: '.waifu',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.waifu.pics/sfw/waifu');
        let wm = `🩵 Random Waifu image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.url }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== NEKO COMMAND ====================
cmd({
    pattern: "neko",
    alias: ["imgneko"],
    react: '💫',
    desc: "Download anime neko images.",
    category: "anime",
    use: '.neko',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.waifu.pics/sfw/neko');
        let wm = `🩷 Random neko image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.url }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== MEGUMIN COMMAND ====================
cmd({
    pattern: "megumin",
    alias: ["imgmegumin"],
    react: '💕',
    desc: "Download anime megumin images.",
    category: "anime",
    use: '.megumin',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.waifu.pics/sfw/megumin');
        let wm = `❤️‍🔥 Random megumin image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.url }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== MAID COMMAND ====================
cmd({
    pattern: "maid",
    alias: ["imgmaid"],
    react: '💫',
    desc: "Download anime maid images.",
    category: "anime",
    use: '.maid',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.waifu.im/search/?included_tags=maid');
        let wm = `😎 Random maid image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.images[0].url }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== AWOO COMMAND ====================
cmd({
    pattern: "awoo",
    alias: ["imgawoo"],
    react: '😎',
    desc: "Download anime awoo images.",
    category: "anime",
    use: '.awoo',
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        let res = await axios.get('https://api.waifu.pics/sfw/awoo');
        let wm = `😎 Random awoo image\n\n©ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX`;
        await conn.sendMessage(from, { image: { url: res.data.url }, caption: wm }, { quoted: mek });
    } catch (e) {
        reply("I cant find this anime.");
        console.log(e);
    }
});

// ==================== ANIMEGIRL COMMAND ====================
cmd({
    pattern: "animegirl",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: '*ANIME GIRL IMAGE* 🥳\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIMEGIRL1 COMMAND ====================
cmd({
    pattern: "animegirl1",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: 'ANIME GIRL IMAGE 👾\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIMEGIRL2 COMMAND ====================
cmd({
    pattern: "animegirl2",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: 'ANIME GIRL IMAGE 👾\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIMEGIRL3 COMMAND ====================
cmd({
    pattern: "animegirl3",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: 'ANIME GIRL IMAGE 👾\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIMEGIRL4 COMMAND ====================
cmd({
    pattern: "animegirl4",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: 'ANIME GIRL IMAGE 👾\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIMEGIRL5 COMMAND ====================
cmd({
    pattern: "animegirl5",
    desc: "Fetch a random anime girl image.",
    category: "fun",
    react: "🧚🏻",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://api.waifu.pics/sfw/waifu`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.url }, caption: 'ANIME GIRL IMAGE 👾\n\n\n> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`*Error Fetching Anime Girl image*: ${e.message}`);
    }
});

// ==================== ANIME COMMAND ====================
cmd({
    pattern: "anime",
    desc: "anime the bot",
    category: "main",
    react: "⛱️",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        let dec = `> KHAN-MD ANIME IMGS*`;
        const images = [
            'https://telegra.ph/file/b26f27aa5daaada031b90.jpg',
            'https://telegra.ph/file/51b44e4b086667361061b.jpg',
            'https://telegra.ph/file/7d165d73f914985542537.jpg',
            'https://telegra.ph/file/3d9732d2657d2d72dc102.jpg',
            'https://telegra.ph/file/8daf7e432a646f3ebe7eb.jpg',
            'https://telegra.ph/file/7514b18ea89da924e7496.jpg',
            'https://telegra.ph/file/ce9cb5acd2cec7693d76b.jpg'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: dec }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== ANIME1 COMMAND ====================
cmd({
    pattern: "anime1",
    desc: "Animal image.",
    react: "🧚‍♀️",
    category: "other",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        const images = [
            'https://i.waifu.pics/aD7t0Bc.jpg',
            'https://i.waifu.pics/PQO5wPN.jpg',
            'https://i.waifu.pics/5At1P4A.jpg',
            'https://i.waifu.pics/MjtH3Ha.jpg',
            'https://i.waifu.pics/QQW7VKy.jpg'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: '> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== ANIME2 COMMAND ====================
cmd({
    pattern: "anime2",
    desc: "Animal image.",
    react: "🧚‍♀️",
    category: "other",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        const images = [
            'https://i.waifu.pics/0r1Bn88.jpg',
            'https://i.waifu.pics/2Xdpuov.png',
            'https://i.waifu.pics/0hx-3AP.png',
            'https://i.waifu.pics/q054x0_.png',
            'https://i.waifu.pics/4lyqRvd.jpg'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: '> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== ANIME3 COMMAND ====================
cmd({
    pattern: "anime3",
    desc: "Animal image.",
    react: "🧚‍♀️",
    category: "other",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        const images = [
            'https://i.waifu.pics/gnpc_Lr.jpeg',
            'https://i.waifu.pics/P6X-ph6.jpg',
            'https://i.waifu.pics/~p5W9~k.png',
            'https://i.waifu.pics/7Apu5C9.jpg',
            'https://i.waifu.pics/OTRfON6.jpg'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: '> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== ANIME4 COMMAND ====================
cmd({
    pattern: "anime4",
    desc: "Animal image.",
    react: "🧚‍♀️",
    category: "other",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        const images = [
            'https://i.waifu.pics/aGgUm80.jpg',
            'https://i.waifu.pics/i~RQhRD.png',
            'https://i.waifu.pics/94LH-aU.jpg',
            'https://i.waifu.pics/V8hvqfK.jpg',
            'https://i.waifu.pics/lMiXE7j.png'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: '> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== ANIME5 COMMAND ====================
cmd({
    pattern: "anime5",
    desc: "Animal image.",
    react: "🧚‍♀️",
    category: "other",
    filename: __filename
}, async (conn, mek, m, { from }) => {
    try {
        const images = [
            'https://i.waifu.pics/-ABlAvr.jpg',
            'https://i.waifu.pics/HNEg0-Q.png',
            'https://i.waifu.pics/3x~ovC6.jpg',
            'https://i.waifu.pics/brv-GJu.jpg',
            'https://i.waifu.pics/FWE8ggD.png'
        ];
        for (const img of images) {
            await conn.sendMessage(from, { image: { url: img }, caption: '> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ Jᴀᴡᴀᴅ TᴇᴄʜX' }, { quoted: mek });
        }
    } catch (e) {
        console.log(e);
        reply(`${e}`);
    }
});

// ==================== DOG COMMAND ====================
cmd({
    pattern: "dog",
    desc: "Fetch a random dog image.",
    category: "fun",
    react: "🐶",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const apiUrl = `https://dog.ceo/api/breeds/image/random`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        await conn.sendMessage(from, { image: { url: data.message }, caption: '> *© Powered By JAWADTECHX*' }, { quoted: mek });
    } catch (e) {
        console.log(e);
        reply(`Error fetching dog image: ${e.message}`);
    }
});


cmd({
    pattern: "unban0",
    desc: "General Appeal - Appeal1",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal1 = `Dear WhatsApp Support,

My account was recently banned. I believe this was a mistake as I use WhatsApp for personal communication only.

I've reviewed the Terms of Service and will ensure full compliance. Please restore my access.

Thank you,
[Your Name]
[Phone Number]`;
    
    await reply(appeal1);
});

cmd({
    pattern: "unban1",
    desc: "Accidental Violation - Appeal2",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal2 = `To WhatsApp Support Team,

I may have accidentally violated terms while messaging. This was unintentional.

I understand the rules now and will be more careful. Please reconsider the ban.

Sincerely,
[Your Name]
[Phone Number]`;
    
    await reply(appeal2);
});

cmd({
    pattern: "unban2",
    desc: "Hacked Account - Appeal3",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal3 = `Dear Support,

My account may have been compromised. I noticed unusual activity before the ban.

I've secured my device and passwords. Please investigate and restore my legitimate access.

Regards,
[Your Name]
[Phone Number]`;
    
    await reply(appeal3);
});

cmd({
    pattern: "unban3",
    desc: "Business Account - Appeal4",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal4 = `Dear WhatsApp Business Support,

My business account has been banned, affecting customer communications.

I use WhatsApp for legitimate business purposes and follow all guidelines. Please review and restore my account.

Business: [Your Business Name]
Phone: [Your Phone Number]

Thank you,
[Your Name]`;
    
    await reply(appeal4);
});

cmd({
    pattern: "unban4",
    desc: "False Report - Appeal5",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal5 = `To WhatsApp Support,

I believe my account was banned due to false reports from others.

I've always used WhatsApp respectfully. Please review my account activity and reconsider the ban.

Phone: [Your Phone Number]

Respectfully,
[Your Name]`;
    
    await reply(appeal5);
});

cmd({
    pattern: "unban5",
    desc: "First-Time Offense - Appeal6",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal6 = `Dear Support Team,

This is my first violation. I apologize and have learned from this mistake.

I promise to strictly follow all terms going forward. Please give me a second chance.

Phone: [Your Phone Number]

Sincerely,
[Your Name]`;
    
    await reply(appeal6);
});

cmd({
    pattern: "unban6",
    desc: "Group Admin Issue - Appeal7",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal7 = `To WhatsApp Support,

As a group administrator, my account was banned. This affects multiple groups I manage.

I ensure all my groups follow community guidelines. Please restore my admin access.

Phone: [Your Phone Number]

Thank you,
[Your Name]`;
    
    await reply(appeal7);
});

cmd({
    pattern: "unban7",
    desc: "Automated System Error - Appeal8",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal8 = `Dear Support,

I believe an automated system mistakenly flagged my account. My activity is normal personal use.

I use WhatsApp only for connecting with family and friends. Please manually review my case.

Phone: [Your Phone Number]

Regards,
[Your Name]`;
    
    await reply(appeal8);
});

cmd({
    pattern: "unban8",
    desc: "Family Emergency - Appeal9",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal9 = `Urgent: To WhatsApp Support,

My account is banned during a family emergency. I need WhatsApp to contact relatives.

This is critically important for family communications. Please expedite restoration.

Phone: [Your Phone Number]
Emergency Contact: [Alternative Contact]

Thank you,
[Your Name]`;
    
    await reply(appeal9);
});

cmd({
    pattern: "unban9",
    desc: "Formal Legal Appeal - Appeal10",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal10 = `FORMAL APPEAL
To: WhatsApp Support Department

Account Number: [Your Phone Number]
Date of Ban: [Date]

I formally appeal the decision to ban my WhatsApp account. I believe this action was taken in error.

I request:
1. Detailed reason for the ban
2. Review of my account activity
3. Restoration of access if no violation exists

I am prepared to provide any additional information required.

Sincerely,
[Your Full Name]
[Email Address]
[Phone Number]`;
    
    await reply(appeal10);
});

cmd({
    pattern: "unban10",
    desc: "Short Simple Appeal - Appeal11",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal11 = `My WhatsApp was banned. Please restore. Phone: [Your Number]`;
    await reply(appeal11);
});

cmd({
    pattern: "unban11",
    desc: "Professional Appeal - Appeal12",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal12 = `To the WhatsApp Support Team,

I am writing to formally request the reinstatement of my account ([Your Phone Number]). 

Upon reviewing my recent activity, I believe there may have been a misunderstanding regarding terms compliance.

I assure you of my commitment to following all platform guidelines moving forward.

Best regards,
[Your Name]
[Your Phone Number]`;
    
    await reply(appeal12);
});

cmd({
    pattern: "unban12",
    desc: "Urgent Appeal - Appeal13",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal13 = `URGENT: Account Restoration Request

Phone: [Your Phone Number]
Date: [Current Date]

My WhatsApp account is essential for daily communications. Please expedite the review process.

Thank you.`;
    
    await reply(appeal13);
});

cmd({
    pattern: "unban13",
    desc: "Polite Request - Appeal14",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal14 = `Hello WhatsApp Team,

Could you please review my banned account? I believe it was an error.

Phone number: [Your Phone Number]

Kind regards,
[Your Name]`;
    
    await reply(appeal14);
});

cmd({
    pattern: "unban14",
    desc: "Detailed Technical Appeal - Appeal15",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal15 = `Technical Support Request

Account: [Your Phone Number]
Issue: Unexpected Ban
Date: [Date of Ban]

Technical Details:
- Device: [Your Device]
- WhatsApp Version: [Version]
- Last Activity: [Brief Description]

I suspect a technical glitch or false positive in the security system. My usage patterns have been normal.

Please conduct a technical review and restore access.

Sincerely,
[Your Name]
[Email: Your Email]`;
    
    await reply(appeal15);
});

cmd({
    pattern: "unban15",
    desc: "Concise Appeal - Appeal16",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal16 = `Please unban my WhatsApp: [Your Phone Number]. I follow all rules.`;
    await reply(appeal16);
});

cmd({
    pattern: "unban16",
    desc: "Long Formal Appeal - Appeal17",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal17 = `FORMAL APPEAL FOR ACCOUNT REINSTATEMENT

To: WhatsApp Administration Department
From: [Your Full Name]
Account: [Your Phone Number]
Date: [Current Date]

1. INTRODUCTION
I am writing to formally appeal the suspension of my WhatsApp account. I have been a user since [Year] and value this platform for personal communication.

2. REASON FOR APPEAL
After careful consideration, I believe the ban was implemented erroneously. My account activity consists solely of legitimate personal communications with family and friends.

3. COMPLIANCE ASSURANCE
I have thoroughly reviewed WhatsApp's Terms of Service and Community Guidelines. I fully understand my responsibilities as a user and commit to strict adherence.

4. REQUEST
I respectfully request:
- A detailed explanation of the violation (if applicable)
- Manual review of my account activity
- Restoration of full account privileges

5. CONTACT INFORMATION
Primary Phone: [Your Phone Number]
Backup Contact: [Alternative Contact]
Email: [Your Email]

I am available to provide any additional information or clarification required for this appeal.

Respectfully submitted,
[Your Signature/Name]`;
    
    await reply(appeal17);
});

cmd({
    pattern: "unban17",
    desc: "Quick Appeal - Appeal18",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal18 = `Account banned. Please check and restore. #: [Your Number]`;
    await reply(appeal18);
});

cmd({
    pattern: "unban18",
    desc: "Apology Format - Appeal19",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal19 = `Dear Support,

I apologize if I violated any rules. It was not intentional.

Please restore my account: [Your Phone Number]

Thank you.`;
    
    await reply(appeal19);
});

cmd({
    pattern: "unban19",
    desc: "Direct Appeal - Appeal20",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal20 = `Restore my WhatsApp account: [Your Phone Number]

I need it for daily communication.`;
    
    await reply(appeal20);
});

cmd({
    pattern: "unban20",
    desc: "Error Report - Appeal21",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal21 = `Error Report: Account Banned in Error

User: [Your Phone Number]
Issue: Account wrongfully banned

Please investigate this error and correct it promptly.`;
    
    await reply(appeal21);
});

cmd({
    pattern: "unban21",
    desc: "Customer Service Format - Appeal22",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal22 = `To Customer Service,

Ticket: Account Ban Appeal
User ID: [Your Phone Number]
Date: [Date]

Issue Description: My account has been banned. I believe this is an error as I use WhatsApp normally.

Request: Please review and restore my account access.

Contact: [Your Phone Number]

Thank you for your assistance.`;
    
    await reply(appeal22);
});

cmd({
    pattern: "unban22",
    desc: "One Sentence Appeal - Appeal23",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal23 = `Please review and restore my banned WhatsApp account: [Your Phone Number].`;
    await reply(appeal23);
});

cmd({
    pattern: "unban23",
    desc: "Security Concern Appeal - Appeal24",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal24 = `Security Appeal

Account: [Your Phone Number]

My account ban raises security concerns. I suspect unauthorized access or system error.

Please verify account ownership and restore secure access.

Contact: [Your Phone Number]`;
    
    await reply(appeal24);
});

cmd({
    pattern: "unban24",
    desc: "Simple Request - Appeal25",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal25 = `Can you please unban my WhatsApp? Number: [Your Phone Number]`;
    await reply(appeal25);
});

cmd({
    pattern: "unban25",
    desc: "Template Format - Appeal26",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal26 = `=== WHATSAPP UNBAN REQUEST ===

• USER: [Your Name]
• NUMBER: [Your Phone Number]
• DATE: [Today's Date]
• STATUS: Banned
• REQUEST: Account Restoration
• REASON: Potential Error

=== END REQUEST ===`;
    
    await reply(appeal26);
});

cmd({
    pattern: "unban26",
    desc: "Bullet Points Appeal - Appeal27",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal27 = `Account Restoration Request:

• Account Number: [Your Phone Number]
• Issue: Unexpected Ban
• Duration: [Number] years user
• Request: Manual Review
• Assurance: Will follow all guidelines
• Contact: [Your Phone Number]`;
    
    await reply(appeal27);
});

cmd({
    pattern: "unban27",
    desc: "Step-by-Step Appeal - Appeal28",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal28 = `Appeal Steps:
1. Account: [Your Phone Number]
2. Problem: Banned unexpectedly
3. Action: Please investigate
4. Result: Restore if clean record
5. Contact: [Your Phone Number]`;
    
    await reply(appeal28);
});

cmd({
    pattern: "unban28",
    desc: "Friendly Appeal - Appeal29",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal29 = `Hey WhatsApp Team,

Hope you're doing well. My account got banned somehow. Could you check it out?

My number: [Your Phone Number]

Thanks a lot!`;
    
    await reply(appeal29);
});

cmd({
    pattern: "unban29",
    desc: "Formal Complaint - Appeal30",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal30 = `FORMAL COMPLAINT: Account Ban

Reference: [Your Phone Number]
Date: [Date]

I wish to register a formal complaint regarding the wrongful ban of my WhatsApp account.

I demand a proper investigation and immediate restoration if found to be in error.

Yours faithfully,
[Your Name]`;
    
    await reply(appeal30);
});

cmd({
    pattern: "unban30",
    desc: "Brief Appeal - Appeal31",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal31 = `WhatsApp banned. Need fix. #: [Your Number]`;
    await reply(appeal31);
});

cmd({
    pattern: "unban31",
    desc: "Structured Appeal - Appeal32",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal32 = `[ACCOUNT APPEAL FORM]

Name: [Your Name]
Number: [Your Phone Number]
Date: [Date]
Issue: Account Ban
Reason: Unknown/Suspected Error
Request: Review & Restoration
Status: Urgent

[END FORM]`;
    
    await reply(appeal32);
});

cmd({
    pattern: "unban32",
    desc: "Casual Appeal - Appeal33",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal33 = `Hi there,

My WhatsApp stopped working suddenly. Can you help fix it?

My number: [Your Phone Number]

Appreciate your help!`;
    
    await reply(appeal33);
});

cmd({
    pattern: "unban33",
    desc: "Official Appeal - Appeal34",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal34 = `OFFICIAL REQUEST

TO: WhatsApp Administration
FROM: [Your Name]
SUBJECT: Account Restoration
DATE: [Date]

REQUEST: Please restore access to account [Your Phone Number]

JUSTIFICATION: Account was banned without clear reason

ACTION REQUIRED: Review and reinstate

CONTACT: [Your Phone Number]`;
    
    await reply(appeal34);
});

cmd({
    pattern: "unban34",
    desc: "Minimal Appeal - Appeal35",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal35 = `Unban request: [Your Phone Number]`;
    await reply(appeal35);
});

cmd({
    pattern: "unban35",
    desc: "Problem-Solution Appeal - Appeal36",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal36 = `Problem: WhatsApp account banned
Account: [Your Phone Number]
Cause: Unknown/Possible error
Solution: Please review and correct
Outcome: Restore account access`;
    
    await reply(appeal36);
});

cmd({
    pattern: "unban36",
    desc: "Question Format - Appeal37",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal37 = `Question: Why is my WhatsApp banned?
Account: [Your Phone Number]
Request: Please check and fix
Follow-up: Restore if no violation found`;
    
    await reply(appeal37);
});

cmd({
    pattern: "unban37",
    desc: "Notification Style - Appeal38",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal38 = `NOTIFICATION: Account Issue

User: [Your Phone Number]
Status: Banned
Action Required: Manual Review
Priority: High
Contact: [Your Phone Number]`;
    
    await reply(appeal38);
});

cmd({
    pattern: "unban38",
    desc: "Conversational Appeal - Appeal39",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal39 = `Hello,

I noticed my WhatsApp isn't working anymore. It says my account is banned.

Could you look into this? My number is [Your Phone Number].

Thank you!`;
    
    await reply(appeal39);
});

cmd({
    pattern: "unban39",
    desc: "List Format Appeal - Appeal40",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal40 = `1. Account: [Your Phone Number]
2. Issue: Banned unexpectedly
3. Duration: [Time since ban]
4. Request: Review account
5. Outcome: Restore access
6. Contact: [Your Phone Number]`;
    
    await reply(appeal40);
});

cmd({
    pattern: "unban40",
    desc: "Straightforward Appeal - Appeal41",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal41 = `Please fix my WhatsApp ban. Number: [Your Phone Number]`;
    await reply(appeal41);
});

cmd({
    pattern: "unban41",
    desc: "Email Style Appeal - Appeal42",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal42 = `Subject: WhatsApp Account Ban Appeal

Dear Support,

I'm writing regarding my banned WhatsApp account ([Your Phone Number]).

I believe this action was taken in error and request a manual review.

Please let me know the outcome.

Best,
[Your Name]
[Your Phone Number]`;
    
    await reply(appeal42);
});

cmd({
    pattern: "unban42",
    desc: "Two-Line Appeal - Appeal43",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal43 = `WhatsApp account banned: [Your Phone Number]
Please review and restore access.`;
    await reply(appeal43);
});

cmd({
    pattern: "unban43",
    desc: "Point Form Appeal - Appeal44",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal44 = `• Issue: Account ban
• Number: [Your Phone Number]
• Reason: Unknown
• Request: Investigation
• Action: Restore if clean`;
    
    await reply(appeal44);
});

cmd({
    pattern: "unban44",
    desc: "Help Request Appeal - Appeal45",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal45 = `Help needed with WhatsApp account.

My account ([Your Phone Number]) is banned.

Can you assist in restoring it?

Thank you.`;
    
    await reply(appeal45);
});

cmd({
    pattern: "unban45",
    desc: "Case Reference Appeal - Appeal46",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal46 = `Case: WhatsApp Ban Appeal
Ref: [Your Phone Number]
Date: [Date]

Description: Account wrongfully banned
Action: Please review case
Resolution: Restore account
Contact: [Your Phone Number]`;
    
    await reply(appeal46);
});

cmd({
    pattern: "unban46",
    desc: "Clean Appeal - Appeal47",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal47 = `Clean account record.
No violations committed.
Please unban: [Your Phone Number]`;
    await reply(appeal47);
});

cmd({
    pattern: "unban47",
    desc: "System Error Appeal - Appeal48",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal48 = `System Error Detected

Account: [Your Phone Number]
Error Type: False ban flag
Impact: Cannot access WhatsApp
Fix: Manual override needed
Status: Urgent`;
    
    await reply(appeal48);
});

cmd({
    pattern: "unban48",
    desc: "Last Appeal - Appeal49",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal49 = `Final appeal attempt.

Account: [Your Phone Number]
Situation: Wrongfully banned
Final request: Please review properly

This is my last appeal attempt.`;
    
    await reply(appeal49);
});

cmd({
    pattern: "unban49",
    desc: "Ultimate Appeal - Appeal50",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal50 = `THE ULTIMATE APPEAL

🔹 ACCOUNT: [Your Phone Number]
🔹 STATUS: BANNED
🔹 TRUTH: NO VIOLATIONS
🔹 REQUEST: RESTORE NOW
🔹 CONTACT: [Your Phone Number]

This is the ultimate appeal for justice. Please do the right thing.`;
    
    await reply(appeal50);
});

cmd({
    pattern: "unban50",
    desc: "Basic Restoration Request - Appeal51",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal51 = `Restoration request for account: [Your Phone Number]`;
    await reply(appeal51);
});

cmd({
    pattern: "unban51",
    desc: "Professional Inquiry - Appeal52",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal52 = `To Whom It May Concern,

I am inquiring about the status of my WhatsApp account ([Your Phone Number]).

The account appears to be banned. Please provide details and restore if appropriate.

Respectfully,
[Your Name]`;
    
    await reply(appeal52);
});

cmd({
    pattern: "unban52",
    desc: "Quick Fix Appeal - Appeal53",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal53 = `Need WhatsApp fix. Number: [Your Phone Number] ASAP`;
    await reply(appeal53);
});

cmd({
    pattern: "unban53",
    desc: "Formal Restoration Request - Appeal54",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal54 = `FORMAL REQUEST FOR ACCOUNT RESTORATION

Requestor: [Your Name]
Account: [Your Phone Number]
Date: [Current Date]

I formally request the restoration of my WhatsApp account which was banned without proper cause.

Please process this request promptly.`;
    
    await reply(appeal54);
});

cmd({
    pattern: "unban54",
    desc: "Simple Fix Appeal - Appeal55",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal55 = `Fix my WhatsApp please: [Your Phone Number]`;
    await reply(appeal55);
});

cmd({
    pattern: "unban55",
    desc: "Detailed Account Issue - Appeal56",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal56 = `Account Issue Report

User: [Your Phone Number]
Problem: Account Ban
Report Date: [Date]
Issue Description: Account was banned unexpectedly without warning or explanation
Suspected Cause: System error or false positive
Impact: Cannot communicate with contacts
Request: Immediate investigation and restoration
Contact: [Your Phone Number]
Status: High Priority`;
    
    await reply(appeal56);
});

cmd({
    pattern: "unban56",
    desc: "Direct Restoration Appeal - Appeal57",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal57 = `Restore account [Your Phone Number] immediately.`;
    await reply(appeal57);
});

cmd({
    pattern: "unban57",
    desc: "Customer Support Ticket - Appeal58",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal58 = `TICKET: WhatsApp Account Ban

Ticket ID: [Your Phone Number]
Issue: Account Suspension
Priority: High
Description: User cannot access WhatsApp account due to ban
Requested Action: Review and restore account
Contact: [Your Phone Number]
Additional Notes: Account used for personal communication only`;
    
    await reply(appeal58);
});

cmd({
    pattern: "unban58",
    desc: "Clear Appeal - Appeal59",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal59 = `Clear account. No violations. Please unban: [Your Phone Number]`;
    await reply(appeal59);
});

cmd({
    pattern: "unban59",
    desc: "Service Request Appeal - Appeal60",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal60 = `SERVICE REQUEST FORM

Service: Account Restoration
User: [Your Name]
Account: [Your Phone Number]
Issue: Account banned
Request Date: [Date]
Expected Resolution: Account access restored
Contact Method: [Your Phone Number]
Notes: Urgent service required`;
    
    await reply(appeal60);
});

cmd({
    pattern: "unban60",
    desc: "Short Technical Appeal - Appeal61",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal61 = `Technical issue: Account ban. Fix: [Your Phone Number]`;
    await reply(appeal61);
});

cmd({
    pattern: "unban61",
    desc: "Comprehensive Appeal - Appeal62",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal62 = `COMPREHENSIVE ACCOUNT APPEAL

ACCOUNT DETAILS
• Phone Number: [Your Phone Number]
• Account Creation: [Year]
• Usage Type: Personal
• Last Access: [Date]

ISSUE SUMMARY
• Status: Banned
• Date of Ban: [Date]
• Notification: No prior warning
• Suspected Reason: Unknown/Error

APPEAL BASIS
1. Clean usage history
2. No terms violations
3. Possible system error
4. Essential communication tool

REQUESTED ACTION
1. Manual account review
2. Removal of ban if unjustified
3. Account restoration
4. Reason explanation if applicable

CONTACT INFORMATION
• Primary: [Your Phone Number]
• Backup: [Alternative Contact]

DECLARATION
I confirm all information is accurate and request fair consideration of this appeal.

[Your Name]
[Date]`;
    
    await reply(appeal62);
});

cmd({
    pattern: "unban62",
    desc: "Instant Appeal - Appeal63",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal63 = `Instant unban needed: [Your Phone Number]`;
    await reply(appeal63);
});

cmd({
    pattern: "unban63",
    desc: "Structured Help Request - Appeal64",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal64 = `HELP REQUEST - ACCOUNT ACCESS

[PROBLEM]
• What: WhatsApp account banned
• Who: [Your Phone Number]
• When: [Date/Time]
• Where: All devices

[IMPACT]
• Cannot message contacts
• Miss important communications
• Daily disruption

[REQUEST]
• Review account immediately
• Restore if no violations
• Provide explanation

[CONTACT]
• [Your Phone Number]
• [Your Email]`;
    
    await reply(appeal64);
});

cmd({
    pattern: "unban64",
    desc: "Plain Text Appeal - Appeal65",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal65 = `My WhatsApp account with number [Your Phone Number] is banned. Please fix this issue. Thank you.`;
    await reply(appeal65);
});

cmd({
    pattern: "unban65",
    desc: "Official Support Ticket - Appeal66",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal66 = `OFFICIAL SUPPORT TICKET

Ticket Number: BAN-[Your Phone Number]
Date: [Current Date]
Category: Account Issue
Subcategory: Wrongful Ban
Priority: Urgent

Description:
User account ([Your Phone Number]) has been banned without apparent reason. User reports normal personal usage only.

Requested Solution:
1. Investigate account activity
2. Verify compliance with terms
3. Restore account if clean
4. Provide resolution report

Contact: [Your Phone Number]
Status: Open/Pending`;
    
    await reply(appeal66);
});

cmd({
    pattern: "unban66",
    desc: "Brief Restoration Appeal - Appeal67",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal67 = `Restore [Your Phone Number] to WhatsApp.`;
    await reply(appeal67);
});

cmd({
    pattern: "unban67",
    desc: "User Experience Appeal - Appeal68",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal68 = `USER EXPERIENCE ISSUE REPORT

User: [Your Phone Number]
Platform: WhatsApp
Issue Type: Account Access
Severity: Critical

Experience Description:
As a long-time WhatsApp user, I suddenly lost access to my account due to an unexpected ban. This severely impacts my daily communication.

Root Cause Analysis:
- No violation of terms
- Possible system error
- No warning received

Resolution Request:
Immediate account restoration with explanation.

Impact Assessment:
High - Affects personal and professional communications.

Contact: [Your Phone Number]`;
    
    await reply(appeal68);
});

cmd({
    pattern: "unban68",
    desc: "Fast Track Appeal - Appeal69",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal69 = `FAST TRACK REQUEST: Unban [Your Phone Number]`;
    await reply(appeal69);
});

cmd({
    pattern: "unban69",
    desc: "System Review Request - Appeal70",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal70 = `SYSTEM REVIEW REQUEST

Account: [Your Phone Number]
Issue: Automated ban system may have erred
Request Type: Manual review override
Justification: Account used normally, no violations observed
Urgency: High
Expected Outcome: Account restoration
Technical Notes: Check for false positives in security algorithms

Submitted by: [Your Name]
Contact: [Your Phone Number]
Date: [Current Date]`;
    
    await reply(appeal70);
});

cmd({
    pattern: "unban70",
    desc: "Basic Help Appeal - Appeal71",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal71 = `Help! WhatsApp banned. Number: [Your Phone Number]`;
    await reply(appeal71);
});

cmd({
    pattern: "unban71",
    desc: "Compliance Assurance Appeal - Appeal72",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal72 = `COMPLIANCE ASSURANCE APPEAL

To WhatsApp Administration,

Regarding account: [Your Phone Number]

Compliance Status:
✓ Terms of Service: Reviewed and understood
✓ Community Guidelines: Fully acknowledged
✓ Usage Pattern: Personal communication only
✓ Security Practices: Maintained appropriately

Assurance Statement:
I hereby assure you of my commitment to maintaining full compliance with all WhatsApp policies and guidelines.

Appeal Basis:
The current ban appears to be an error as my account activity aligns with all platform requirements.

Restoration Request:
Please restore account access and consider this my formal compliance assurance.

Sincerely,
[Your Name]
[Your Phone Number]`;
    
    await reply(appeal72);
});

cmd({
    pattern: "unban72",
    desc: "Emergency Access Appeal - Appeal73",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal73 = `EMERGENCY: Need WhatsApp access now! [Your Phone Number]`;
    await reply(appeal73);
});

cmd({
    pattern: "unban73",
    desc: "Account Verification Appeal - Appeal74",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal74 = `ACCOUNT VERIFICATION REQUEST

Subject: Ban Reversal Request
Account Holder: [Your Name]
Account Number: [Your Phone Number]
Verification Type: Manual review requested

Verification Points:
1. Identity Verification: Willing to provide
2. Usage Pattern: Normal personal use
3. Compliance Check: No violations found
4. Security Status: Account secure

Request:
Please verify account legitimacy and remove ban if verified.

Verification Contact:
[Your Phone Number]
[Optional: Email Address]

Verification Deadline: [Date]
Priority: High`;
    
    await reply(appeal74);
});

cmd({
    pattern: "unban74",
    desc: "Simple Solution Appeal - Appeal75",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal75 = `Solution: Unban [Your Phone Number] from WhatsApp.`;
    await reply(appeal75);
});

cmd({
    pattern: "unban75",
    desc: "Platform Issue Report - Appeal76",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal76 = `PLATFORM ISSUE REPORT

Report ID: [Your Phone Number]-BAN
Platform: WhatsApp
Issue Category: Account Management
Subcategory: Wrongful Suspension

Issue Description:
User account ([Your Phone Number]) has been suspended/banned without apparent justification. User reports standard platform usage with no policy violations.

Technical Observations:
- No warning notifications received
- Sudden access termination
- Possible platform bug or error

User Impact:
- Communication disruption
- Data access lost
- Service interruption

Resolution Path:
1. Technical investigation
2. Account activity audit
3. Ban reversal if unjustified
4. System fix if platform error

Reported by: [Your Name]
Contact: [Your Phone Number]
Report Date: [Current Date]
Status: Requires immediate attention`;
    
    await reply(appeal76);
});

cmd({
    pattern: "unban76",
    desc: "Direct Fix Appeal - Appeal77",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal77 = `Fix required: [Your Phone Number] banned incorrectly.`;
    await reply(appeal77);
});

cmd({
    pattern: "unban77",
    desc: "Access Restoration Protocol - Appeal78",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal78 = `ACCESS RESTORATION PROTOCOL

Protocol: ARP-[Your Phone Number]
Initiated: [Current Date]
Subject: WhatsApp Account Ban Reversal

PROTOCOL STEPS:
1. ACCOUNT IDENTIFICATION
   • User: [Your Name]
   • Number: [Your Phone Number]
   • Creation Date: [Approximate Date]

2. ISSUE DIAGNOSIS
   • Status: Banned
   • Code: Unknown
   • Trigger: Suspected error
   • Impact: Full access denied

3. RESTORATION REQUEST
   • Action: Manual review
   • Authority: Admin override
   • Verification: Account audit
   • Outcome: Access restored

4. COMPLIANCE CHECK
   • Terms: Acknowledged
   • Guidelines: Understood
   • Future: Will comply

5. CONTACT PROTOCOL
   • Primary: [Your Phone Number]
   • Status Updates: Required
   • Resolution: Expected within 48h

PROTOCOL STATUS: Active
PRIORITY: Critical
EXPECTED RESOLUTION: Account restoration`;
    
    await reply(appeal78);
});

cmd({
    pattern: "unban78",
    desc: "Quick Help Appeal - Appeal79",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal79 = `Quick help: Unban [Your Phone Number] please.`;
    await reply(appeal79);
});

cmd({
    pattern: "unban79",
    desc: "User Rights Appeal - Appeal80",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal80 = `USER RIGHTS APPEAL

Under fair platform usage principles, I appeal the ban of my WhatsApp account.

Account Information:
• User: [Your Name]
• Account: [Your Phone Number]
• Service: WhatsApp
• Status: Banned

User Rights Asserted:
1. Right to fair treatment
2. Right to service access
3. Right to appeal decisions
4. Right to explanation

Appeal Basis:
- No violation of terms
- Consistent normal usage
- Possible system error
- Lack of warning/explanation

Requested Actions:
1. Transparent review process
2. Evidence of violation (if any)
3. Fair reconsideration
4. Access restoration if justified

User Cooperation:
Willing to provide any required verification or information.

Contact for Rights Discussion:
[Your Phone Number]

Appeal Date: [Current Date]
Expected Response: Within reasonable timeframe`;
    
    await reply(appeal80);
});

cmd({
    pattern: "unban80",
    desc: "Instant Fix Appeal - Appeal81",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal81 = `Instant fix: Restore [Your Phone Number] to WhatsApp.`;
    await reply(appeal81);
});

cmd({
    pattern: "unban81",
    desc: "Service Disruption Report - Appeal82",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal82 = `SERVICE DISRUPTION REPORT

Report Type: Critical Service Failure
Service: WhatsApp Messaging
User Account: [Your Phone Number]
Disruption Start: [Date/Time]
Duration: Ongoing
Severity: Complete service loss

DISRUPTION DETAILS:
• Service Status: Account banned
• Impact: 100% service interruption
• User Count Affected: 1 (primary user)
• Dependency Level: High (essential communications)

ROOT CAUSE ANALYSIS (User Perspective):
- No policy violations committed
- No warning received
- Possible platform error
- Automated system false positive

BUSINESS IMPACT (Personal):
- Communication breakdown
- Missed important messages
- Social connection loss
- Daily routine disruption

RESOLUTION REQUEST:
1. Immediate service restoration
2. Technical investigation
3. Cause identification
4. Prevention measures

ESCALATION PATH:
Direct to platform support team

CONTACT FOR UPDATES:
[Your Phone Number]

REPORT STATUS: Urgent attention required
EXPECTED RESOLUTION TIME: Immediate`;
    
    await reply(appeal82);
});

cmd({
    pattern: "unban82",
    desc: "Basic Unban Request - Appeal83",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal83 = `Unban request for: [Your Phone Number]`;
    await reply(appeal83);
});

cmd({
    pattern: "unban83",
    desc: "Quality Assurance Appeal - Appeal84",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal84 = `QUALITY ASSURANCE APPEAL

QA Reference: BAN-APPEAL-[Your Phone Number]
Date: [Current Date]

ISSUE IDENTIFICATION:
• Product: WhatsApp
• Component: Account Management
• Defect: Wrongful account ban
• Severity: Critical
• Priority: Highest

QUALITY METRICS AFFECTED:
1. Service Availability: 0% (complete outage)
2. User Satisfaction: Severely impacted
3. Platform Reliability: Questioned
4. Trust Factor: Diminished

ROOT CAUSE HYPOTHESIS:
- False positive in security algorithms
- System error during routine check
- Misinterpretation of normal usage patterns
- Lack of human verification layer

QUALITY IMPROVEMENT REQUEST:
1. Manual quality check of ban decision
2. Account activity audit by human agent
3. Ban reversal if quality standards not met
4. Process improvement to prevent recurrence

QUALITY ASSURANCE MEASURES OFFERED:
- Willing to participate in QA review
- Can provide usage pattern data
- Available for verification calls

EXPECTED QUALITY OUTCOME:
Restoration of service to acceptable quality standards.

QA CONTACT:
[Your Phone Number]

SLA EXPECTATION:
Resolution within 24 hours due to critical severity.`;
    
    await reply(appeal84);
});

cmd({
    pattern: "unban84",
    desc: "Simple Restoration Appeal - Appeal85",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal85 = `Restore [Your Phone Number]. That's all.`;
    await reply(appeal85);
});

cmd({
    pattern: "unban85",
    desc: "Technical Support Case - Appeal86",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal86 = `TECHNICAL SUPPORT CASE

Case ID: TS-[Your Phone Number]-BAN
Opening Date: [Current Date]
Case Type: Account Access
Priority Level: P1 (Critical)

TECHNICAL SYMPTOMS:
• Application: WhatsApp
• User: [Your Phone Number]
• Symptom: Account banned
• Error Message: "Account banned" or similar
• Replication: Consistent across all devices

TECHNICAL ANALYSIS REQUESTED:
1. Server-side log analysis
2. Account flagging investigation
3. Security algorithm review
4. Authentication system check

TECHNICAL DATA AVAILABLE:
- Device information
- Network details
- Usage timestamps (approximate)
- Contact list (metadata only)

TECHNICAL RESOLUTION PATH:
1. Diagnostic data collection
2. Root cause identification
3. Technical fix implementation
4. Service restoration

TECHNICAL CONTACT:
[Your Phone Number]

ESCALATION PATH:
Immediate escalation to senior technical team required.

RESOLUTION ETA:
Due to critical priority, resolution expected within 12 hours.

TECHNICAL NOTES:
User reports normal usage pattern, suggesting possible technical error in ban system.`;
    
    await reply(appeal86);
});

cmd({
    pattern: "unban86",
    desc: "Clear Request Appeal - Appeal87",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal87 = `Clear request: Unban [Your Phone Number] from WhatsApp ban.`;
    await reply(appeal87);
});

cmd({
    pattern: "unban87",
    desc: "Process Appeal - Appeal88",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal88 = `PROCESS APPEAL DOCUMENT

Document Type: Formal Process Appeal
Reference: PA-[Your Phone Number]
Date: [Current Date]

PROCESS IN QUESTION:
WhatsApp Account Ban Process

APPEAL GROUNDS:
1. Process Error: Ban applied incorrectly
2. Due Process: Lack of warning or explanation
3. Review Process: No appeal mechanism provided
4. Verification Process: No human verification

PROCESS FLAWS IDENTIFIED:
- Automated decision without oversight
- No pre-ban notification
- No detailed violation explanation
- No immediate appeal channel

PROCESS IMPROVEMENT REQUESTED:
1. Process audit of this ban case
2. Human review of automated decision
3. Process correction if error found
4. Process documentation provided

PROCESS OUTCOME SOUGHT:
1. Ban reversal if process flawed
2. Process explanation received
3. Account restoration
4. Process improvement commitment

PROCESS CONTACT:
[Your Phone Number]

PROCESS TIMELINE EXPECTATION:
- Acknowledgement: Within 4 hours
- Review: Within 24 hours
- Resolution: Within 48 hours

PROCESS COMPLIANCE:
Willing to comply with any legitimate verification process.`;
    
    await reply(appeal88);
});

cmd({
    pattern: "unban88",
    desc: "Direct Solution Appeal - Appeal89",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal89 = `Solution: Remove ban from [Your Phone Number].`;
    await reply(appeal89);
});

cmd({
    pattern: "unban89",
    desc: "Final Comprehensive Appeal - Appeal90",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal90 = `FINAL COMPREHENSIVE APPEAL

APPEAL SUMMARY
This document represents a comprehensive final appeal for the restoration of WhatsApp account [Your Phone Number].

SECTION 1: ACCOUNT PROFILE
• Account Holder: [Your Name]
• Phone Number: [Your Phone Number]
• Account Age: [Years/Months]
• Usage Type: Exclusive personal use
• Device: Primary mobile device
• Backup: Regular chat backup enabled

SECTION 2: INCIDENT TIMELINE
• Pre-ban Activity: Normal messaging patterns
• Ban Date: [Date]
• Ban Time: [Approximate Time]
• Notification: Sudden, no warning
• Current Status: Complete access denial

SECTION 3: COMPLIANCE STATUS
✓ Terms of Service: Fully compliant
✓ Community Guidelines: Never violated
✓ Security Practices: Maintained properly
✓ Usage Patterns: Within normal limits
✓ Content Shared: Appropriate always

SECTION 4: ERROR HYPOTHESIS
Based on available information, potential errors include:
1. Automated system false positive
2. Security algorithm misinterpretation
3. Account confusion/mix-up
4. Technical glitch during update
5. Unauthorized reporting abuse

SECTION 5: IMPACT ASSESSMENT
• Personal: Communication isolation
• Social: Connection disruption
• Practical: Daily coordination affected
• Emotional: Stress and inconvenience
• Trust: Platform confidence reduced

SECTION 6: RESTORATION JUSTIFICATION
1. No legitimate violation occurred
2. Account essential for daily life
3. Willingness to verify identity
4. Commitment to future compliance
5. Fair treatment expectation

SECTION 7: SPECIFIC REQUESTS
1. Immediate manual account review
2. Transparent violation explanation (if any)
3. Ban reversal if unjustified
4. Account restoration with full functionality
5. Assurance against future erroneous bans

SECTION 8: USER COMMITMENTS
• Full compliance with all policies
• Cooperation with any verification
• Responsible platform usage
• Timely response to inquiries
• Constructive feedback provision

SECTION 9: CONTACT PROTOCOL
Primary Contact: [Your Phone Number]
Availability: Immediate response
Verification: Willing to complete any required
Follow-up: Available for status updates

SECTION 10: EXPECTED OUTCOME
• Timeline: Resolution within 24 hours
• Outcome: Account restoration
• Communication: Clear explanation
• Assurance: Non-recurrence guarantee

FINAL APPEAL NOTE:
This represents my complete and final appeal. I trust in a fair review process and timely resolution.

Submitted with hope for justice,
[Your Full Name]
[Your Phone Number]
[Current Date and Time]`;
    
    await reply(appeal90);
});

cmd({
    pattern: "unban90",
    desc: "Ultra Short Appeal - Appeal91",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal91 = `Unban: [Your Phone Number]`;
    await reply(appeal91);
});

cmd({
    pattern: "unban91",
    desc: "System Alert Appeal - Appeal92",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal92 = `🚨 SYSTEM ALERT: Account Ban Error 🚨

Affected Account: [Your Phone Number]
Alert Type: False Positive Ban
Severity: Critical
Action Required: Immediate Manual Override
Contact: [Your Phone Number]
Resolution: Restore Account Access`;
    
    await reply(appeal92);
});

cmd({
    pattern: "unban92",
    desc: "Basic Fix Appeal - Appeal93",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal93 = `Fix ban on [Your Phone Number].`;
    await reply(appeal93);
});

cmd({
    pattern: "unban93",
    desc: "Priority Ticket Appeal - Appeal94",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal94 = `🔴 PRIORITY TICKET 🔴

Ticket: UNBAN-[Your Phone Number]
Status: OPEN - URGENT
Category: Account Emergency
User: [Your Name]
Issue: Wrongful Ban
Impact: Critical
ETA: Immediate
Action: Manual Review & Restore
Contact: [Your Phone Number]
Notes: System error suspected`;
    
    await reply(appeal94);
});

cmd({
    pattern: "unban94",
    desc: "Direct Action Appeal - Appeal95",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal95 = `Action needed: Unban [Your Phone Number] now.`;
    await reply(appeal95);
});

cmd({
    pattern: "unban95",
    desc: "Emergency Ticket Appeal - Appeal96",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal96 = `⚠️ EMERGENCY TICKET ⚠️

Code: EMER-BAN-[Your Phone Number]
Time: [Current Time]
Status: CRITICAL
Issue: Account Wrongfully Banned
User Impact: TOTAL SERVICE LOSS
Required: IMMEDIATE ADMIN ACTION
Contact: [Your Phone Number]
Resolution: RESTORE ACCESS NOW`;
    
    await reply(appeal96);
});

cmd({
    pattern: "unban96",
    desc: "Simple Command Appeal - Appeal97",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal97 = `Command: Restore [Your Phone Number].`;
    await reply(appeal97);
});

cmd({
    pattern: "unban97",
    desc: "Critical Alert Appeal - Appeal98",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal98 = `🔔 CRITICAL ALERT 🔔

ALERT: Account Ban Error
ACCOUNT: [Your Phone Number]
LEVEL: URGENT
ACTION: Manual Intervention Required
STATUS: False Positive Detected
RESOLUTION: Ban Reversal Needed
CONTACT: [Your Phone Number]
TIME: [Current Time]`;
    
    await reply(appeal98);
});

cmd({
    pattern: "unban98",
    desc: "Last Resort Appeal - Appeal99",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal99 = `🆘 LAST RESORT APPEAL 🆘

This is my final attempt.
Account: [Your Phone Number]
Situation: Wrongfully banned
Desperation: Maximum
Request: Human review please
Hope: Restoration
Contact: [Your Phone Number]
Time: Now or never`;
    
    await reply(appeal99);
});

cmd({
    pattern: "unban99",
    desc: "The Ultimate Final Appeal - Appeal100",
    category: "other",
    react: "🦄",
    filename: __filename
},
async (conn, mek, m, { from, args, q, reply }) => {
    const appeal100 = `🎯 THE ULTIMATE FINAL APPEAL 🎯

🌟 ACCOUNT: [Your Phone Number]
🌟 STATUS: UNJUSTLY BANNED
🌟 TRUTH: ZERO VIOLATIONS
🌟 REQUEST: RESTORE NOW
🌟 CONTACT: [Your Phone Number]
🌟 URGENCY: MAXIMUM
🌟 HOPE: FINAL ATTEMPT
🌟 OUTCOME: PLEASE DO RIGHT

This is appeal #100. The final one.
Please restore justice and my account.`;
    
    await reply(appeal100);
});
