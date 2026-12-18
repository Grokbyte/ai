import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import axios from 'axios';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Pubg } from '../lib/helper.js';

const __filename = fileURLToPath(import.meta.url);

const Jawi1 = "https://xjawadtech.onrender.com";
const Jawi2 = "https://xjawadtech.vercel.app";
const API_KEY = Pubg;

const jadu = Buffer.from(
    "aHR0cHM6Ly9hcGktYWJ6dGVjaC5hcHBzLm1pc3RyYWwucnVu",
    "base64"
).toString("utf8");

const JADU_YTDL = `${jadu}/download/ytdl`;
const JADU_YTMP3 = `${jadu}/download/ytmp3`;

const YTS_TIMEOUT = 15000;
const AUDIO_TIMEOUT = 30000;
const VIDEO_FETCH_TIMEOUT = 60000;
const VIDEO_DOWNLOAD_TIMEOUT = 300000;
const DOC_SIZE_LIMIT_MB = 150;
const MIN_VALID_SIZE_BYTES = 10000;

function getBotName(userConfig) {
    return userConfig?.BOT_NAME || global?.config?.BOT_NAME || "JawadTechX";
}

function toSmallCaps(text) {
    const map = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ғ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
        'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
        'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ'
    };
    return text.split('').map(c => map[c.toLowerCase()] || c).join('');
}

function getVideoId(url) {
    if (!url || typeof url !== 'string') return null;
    const patterns = [
        /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
        /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
        /(?:m\.youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
        /(?:music\.youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/
    ];
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) return match[1];
    }
    return null;
}

function sanitizeTitle(title) {
    return String(title || "video").replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
}

function apiToVid(data) {
    if (!data || data.status !== true || !data.results?.length) return null;
    const r = data.results[0];
    if (!r || !r.url) return null;
    return {
        title: r.title || null,
        url: r.url,
        thumbnail: r.thumbnail || null,
        timestamp: r.timestamp || null,
        views: r.views ?? null,
        author: r.author?.name ? { name: r.author.name } : null,
        videoId: r.videoId || null
    };
}

function mapApiResultToVid(r) {
    return {
        title: r.title,
        url: r.url,
        thumbnail: r.thumbnail,
        timestamp: r.timestamp || '-',
        seconds: r.seconds || 0,
        views: r.views || 0,
        viewsText: r.viewsText || (r.views ? r.views.toLocaleString() : 'N/A'),
        author: { name: r.author?.name || 'Unknown', url: r.author?.url || '' },
        description: r.description || '',
        ago: r.ago || ''
    };
}

function buildAudioInfoCaption(vid, BOT_NAME) {
    return `- *AUDIO DOWNLOADER 🎧*
╭━━❐━⪼
┇๏ *Title* - ${vid.title}
┇๏ *Duration* - ${vid.timestamp}
┇๏ *Views* - ${vid.views?.toLocaleString() || 'N/A'}
┇๏ *Author* - ${vid.author?.name || 'Unknown'}
┇๏ *Status* - Downloading...
╰━━❑━⪼
> Powered by ${BOT_NAME}`;
}

function buildVideoInfoCaption(vid, BOT_NAME) {
    return `*🎬 VIDEO DOWNLOADER*

🎞️ *Title:* ${vid.title}
📺 *Channel:* ${vid.author?.name || 'Unknown'}
🕒 *Duration:* ${vid.timestamp}
👀 *Views:* ${vid.views?.toLocaleString() || 'N/A'}

*Status:* Downloading Video...

> Powered by ${BOT_NAME}`;
}

function buildCartoonInfoCaption(vid, BOT_NAME) {
    return `*🧸 CARTOON DOWNLOADER*

🎞️ *Title:* ${vid.title}
📺 *Channel:* ${vid.author?.name || 'Unknown'}
🕒 *Duration:* ${vid.timestamp}

*Status:* Downloading Cartoon...

> Powered by ${BOT_NAME}`;
}

function buildBoxInfoCaption(headerTitle, emoji, vid, BOT_NAME, status) {
    return `*╭┈───〔 ${toSmallCaps(headerTitle)} 〕┈───⊷*
*├▢ ${emoji} Title:* ${vid.title}
*├▢ 📺 Channel:* ${vid.author?.name || 'Unknown'}
*├▢ ⏰ Duration:* ${vid.timestamp}
*├▢ 👀 Views:* ${vid.views?.toLocaleString() || 'N/A'}
*╰───────────────────⊷*
_⚡ ${status}_

> Powered by ${BOT_NAME}`;
}

async function searchYouTubeByPackage(query) {
    try {
        const { default: yts } = await import('yt-search');
        const search = await yts(query);
        const v = search?.videos?.[0];
        if (!v) return null;
        return {
            title: v.title || null,
            url: v.url,
            thumbnail: v.thumbnail || null,
            timestamp: v.timestamp || null,
            views: v.views ?? null,
            author: v.author?.name ? { name: v.author.name } : null,
            videoId: v.videoId || null
        };
    } catch (_) {
        return null;
    }
}

async function searchYouTubeByJawad(query) {
    try {
        const apiUrl = `${Jawi2}/yts?q=${encodeURIComponent(query)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: YTS_TIMEOUT });
        return apiToVid(data);
    } catch (_) {
        return null;
    }
}

async function searchYouTube(query) {
    const byPackage = await searchYouTubeByPackage(query);
    if (byPackage) return byPackage;
    return await searchYouTubeByJawad(query);
}

async function getVideoByUrl(url, videoId) {
    let vid = null;
    try {
        const { default: yts } = await import('yt-search');
        const v = await yts({ videoId });
        if (v) {
            return {
                title: v.title || null,
                url: v.url,
                thumbnail: v.thumbnail || null,
                timestamp: v.timestamp || null,
                views: v.views ?? null,
                author: v.author?.name ? { name: v.author.name } : null,
                videoId: v.videoId || null
            };
        }
    } catch (_) {}

    try {
        const apiUrl = `${Jawi2}/yts?url=${encodeURIComponent(url)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: YTS_TIMEOUT });
        vid = apiToVid(data);
        if (vid && vid.title) return vid;
    } catch (_) {}

    return vid;
}

async function getVideoInfo(text) {
    const isUrl = text.startsWith('http://') || text.startsWith('https://');

    if (isUrl) {
        const videoId = getVideoId(text);
        if (!videoId) return { error: "❌ Invalid YouTube URL!" };
        const vid = await getVideoByUrl(text, videoId);
        if (vid) return { vid, url: vid.url };
        return { error: "❌ No results found!" };
    }

    const vid = await searchYouTube(text);
    if (vid) return { vid, url: vid.url };
    return { error: "❌ No results found!" };
}

// ===== AUDIO: jadu -> Jawi1 -> Jawi2 =====
async function getAudioUrlFromJadu(url) {
    try {
        const apiUrl = `${JADU_YTMP3}?url=${encodeURIComponent(url)}`;
        const { data } = await axios.get(apiUrl, { timeout: AUDIO_TIMEOUT });
        if (data?.status === true) {
            return data.downloadUrl || data.url || data.download?.downloadUrl || data.download?.url || null;
        }
    } catch (_) {}
    return null;
}

async function getAudioUrlFromJawi1(url) {
    try {
        const apiUrl = `${Jawi1}/ytmp3?url=${encodeURIComponent(url)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: AUDIO_TIMEOUT });
        if (data?.success && data?.downloadUrl) return data.downloadUrl;
    } catch (_) {}
    return null;
}

async function getAudioUrlFromJawi2(url) {
    try {
        const apiUrl = `${Jawi2}/ytmp3?url=${encodeURIComponent(url)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: AUDIO_TIMEOUT });
        if (data?.success && data?.downloadUrl) return data.downloadUrl;
    } catch (_) {}
    return null;
}

async function getAudioUrl(url) {
    const fromJadu = await getAudioUrlFromJadu(url);
    if (fromJadu) return fromJadu;
    const fromJawi1 = await getAudioUrlFromJawi1(url);
    if (fromJawi1) return fromJawi1;
    return await getAudioUrlFromJawi2(url);
}

async function sendAudioDirect(conn, from, mek, vid, titleOverride) {
    const title = titleOverride || vid.title;
    const audioUrl = await getAudioUrl(vid.url);
    if (!audioUrl) return false;

    try {
        await conn.sendMessage(from, {
            audio: { url: audioUrl },
            mimetype: "audio/mpeg",
            fileName: `${title}.mp3`,
            ptt: false
        }, { quoted: mek });
        return true;
    } catch (_) {
        return false;
    }
}

// ===== VIDEO: Jawi1 -> jadu -> Jawi2 =====
async function fetchVideoFromJawi1(url) {
    try {
        const apiUrl = `${Jawi1}/ytmp4?url=${encodeURIComponent(url)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: VIDEO_FETCH_TIMEOUT });
        if (data?.success && data?.downloadUrl) {
            return {
                downloadUrl: data.downloadUrl,
                format: data.format || 'mp4',
                quality: data.quality || '360p',
                title: data.title || null
            };
        }
    } catch (_) {}
    return null;
}

async function fetchVideoFromJadu(url) {
    try {
        const apiUrl = `${JADU_YTDL}?url=${encodeURIComponent(url)}`;
        const { data } = await axios.get(apiUrl, { timeout: VIDEO_FETCH_TIMEOUT });
        if (data?.status === true) {
            let downloadUrl = data.downloadUrl || data.url;
            if (!downloadUrl && Array.isArray(data.video) && data.video.length) {
                downloadUrl = data.video[0].url;
            }
            if (downloadUrl) {
                return {
                    downloadUrl,
                    format: 'mp4',
                    quality: data.quality || '720p',
                    title: data.title || null
                };
            }
        }
    } catch (_) {}
    return null;
}

async function fetchVideoFromJawi2(url) {
    try {
        const apiUrl = `${Jawi2}/ytmp4?url=${encodeURIComponent(url)}&key=${API_KEY}`;
        const { data } = await axios.get(apiUrl, { timeout: VIDEO_FETCH_TIMEOUT });
        if (data?.success && data?.downloadUrl) {
            return {
                downloadUrl: data.downloadUrl,
                format: data.format || 'mp4',
                quality: data.quality || '360p',
                title: data.title || null
            };
        }
    } catch (_) {}
    return null;
}

async function downloadToDisk(url, ext) {
    const tempPath = path.join(os.tmpdir(), `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`);
    try {
        const response = await axios({
            method: 'GET',
            url,
            responseType: 'stream',
            timeout: VIDEO_DOWNLOAD_TIMEOUT,
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
            validateStatus: (status) => status >= 200 && status < 400
        });

        const contentType = String(response.headers?.["content-type"] || "").toLowerCase();
        if (contentType.includes("text/html") || contentType.includes("application/json")) {
            try { response.data.destroy(); } catch (_) {}
            return null;
        }

        const writer = fs.createWriteStream(tempPath);
        response.data.pipe(writer);
        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
            response.data.on('error', reject);
        });

        const stats = fs.statSync(tempPath);
        if (stats.size < MIN_VALID_SIZE_BYTES) {
            try { fs.unlinkSync(tempPath); } catch (_) {}
            return null;
        }

        return { path: tempPath, sizeMB: stats.size / (1024 * 1024) };
    } catch (_) {
        if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return null;
    }
}

async function tryDownloadFromSource(source, vid) {
    if (!source?.downloadUrl) return null;
    const downloaded = await downloadToDisk(source.downloadUrl, 'mp4');
    if (!downloaded) return null;
    return { ...downloaded, title: source.title || vid.title, quality: source.quality };
}

async function fetchAndDownloadVideo(url, vid) {
    const fromJawi1 = await fetchVideoFromJawi1(url);
    if (fromJawi1) {
        const dl = await tryDownloadFromSource(fromJawi1, vid);
        if (dl) return dl;
    }

    const fromJadu = await fetchVideoFromJadu(url);
    if (fromJadu) {
        const dl = await tryDownloadFromSource(fromJadu, vid);
        if (dl) return dl;
    }

    const fromJawi2 = await fetchVideoFromJawi2(url);
    if (fromJawi2) {
        const dl = await tryDownloadFromSource(fromJawi2, vid);
        if (dl) return dl;
    }

    return null;
}

async function sendVideoBySize(conn, from, mek, downloaded, BOT_NAME, asDocOnly = false) {
    const title = sanitizeTitle(downloaded.title);
    const fileName = `${title}.mp4`;
    const sizeMB = downloaded.sizeMB;
    const tempPath = downloaded.path;

    try {
        if (asDocOnly || sizeMB > DOC_SIZE_LIMIT_MB) {
            await conn.sendMessage(from, {
                document: { url: tempPath },
                mimetype: "video/mp4",
                fileName,
                caption: `🎬 *${title}*\n📄 Video Document (${sizeMB.toFixed(1)}MB)\n\n> Powered by ${BOT_NAME}`
            }, { quoted: mek });
        } else {
            await conn.sendMessage(from, {
                video: { url: tempPath },
                mimetype: "video/mp4",
                fileName,
                caption: `🎬 *${title}*\n🎞️ ${downloaded.quality || "MP4"}\n\n> Powered by ${BOT_NAME}`
            }, { quoted: mek });
        }
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return true;
    } catch (_) {
        if (fs.existsSync(tempPath)) {
            try { fs.unlinkSync(tempPath); } catch (_) {}
        }
        return false;
    }
}

// ================= COMMANDS =================

cmd({
    pattern: "play",
    alias: ["song"],
    desc: "Download YouTube audio",
    category: "download",
    react: "🎧",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("❌ Please provide song name\nExample: .play Shape of You");

        const info = await getVideoInfo(text);
        if (info.error) return reply(info.error);
        const { vid, url } = info;

        await conn.sendMessage(from, {
            image: { url: vid.thumbnail },
            caption: buildAudioInfoCaption(vid, BOT_NAME)
        }, { quoted: mek });

        const ok = await sendAudioDirect(conn, from, mek, { ...vid, url });
        if (!ok) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ Audio download failed! Try again later.");
        }

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (err) {
        reply("❌ Error occurred! Please try again later.");
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
    }
});

cmd({
    pattern: "video",
    alias: ["ytmp4"],
    desc: "Download YouTube video",
    category: "download",
    react: "📹",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("🎥 Please provide a video name or link!\n\nExample: `.video Alone Marshmello`");

        const info = await getVideoInfo(text);
        if (info.error) return reply(info.error);
        const { vid, url } = info;

        await conn.sendMessage(from, {
            image: { url: vid.thumbnail },
            caption: buildVideoInfoCaption(vid, BOT_NAME)
        }, { quoted: mek });

        const downloaded = await fetchAndDownloadVideo(url, vid);
        if (!downloaded) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ Video download failed! Try again later.");
        }

        const ok = await sendVideoBySize(conn, from, mek, downloaded, BOT_NAME);
        if (ok) await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            reply("❌ Video download failed! Try again later.");
        }
    } catch (e) {
        reply("❌ Video download failed! Try again later.");
    }
});

cmd({
    pattern: "drama",
    desc: "Download drama episode",
    category: "download",
    react: "🎭",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("🎭 Please provide drama name!\n\nExample: `.drama Breaking Bad`");

        const info = await getVideoInfo(`${text} drama`);
        if (info.error) return reply(info.error);
        const { vid, url } = info;

        await conn.sendMessage(from, {
            image: { url: vid.thumbnail },
            caption: buildBoxInfoCaption('Drama Downloader', '🎭', vid, BOT_NAME, 'Downloading Drama...')
        }, { quoted: mek });

        const downloaded = await fetchAndDownloadVideo(url, vid);
        if (!downloaded) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ Video download failed! Try again later.");
        }

        const ok = await sendVideoBySize(conn, from, mek, downloaded, BOT_NAME);
        if (ok) await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            reply("❌ Video download failed! Try again later.");
        }
    } catch (e) { reply("❌ Error occurred! Please try again later."); }
});

cmd({
    pattern: "movie",
    alias: ["film", "mv"],
    desc: "Download full movie",
    category: "download",
    react: "🍿",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("🎬 Please provide a movie name or link!\n\nExample: `.movie Interstellar`");

        const info = await getVideoInfo(`${text} full movie`);
        if (info.error) return reply(info.error);
        const { vid, url } = info;

        await conn.sendMessage(from, {
            image: { url: vid.thumbnail },
            caption: buildBoxInfoCaption('Movie Downloader', '🍿', vid, BOT_NAME, 'Downloading as document...')
        }, { quoted: mek });

        const downloaded = await fetchAndDownloadVideo(url, vid);
        if (!downloaded) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ Video download failed! Try again later.");
        }

        const ok = await sendVideoBySize(conn, from, mek, downloaded, BOT_NAME, true);
        if (ok) await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            reply("❌ Video download failed! Try again later.");
        }
    } catch (e) { reply("❌ Video download failed! Try again later."); }
});

cmd({
    pattern: "cartoon",
    desc: "Download cartoon video",
    category: "download",
    react: "🎨",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("🎨 Please provide cartoon name!\n\nExample: `.cartoon Tom and Jerry`");

        const info = await getVideoInfo(`${text} cartoon`);
        if (info.error) return reply(info.error);
        const { vid, url } = info;

        await conn.sendMessage(from, {
            image: { url: vid.thumbnail },
            caption: buildCartoonInfoCaption(vid, BOT_NAME)
        }, { quoted: mek });

        const downloaded = await fetchAndDownloadVideo(url, vid);
        if (!downloaded) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ Video download failed! Try again later.");
        }

        const ok = await sendVideoBySize(conn, from, mek, downloaded, BOT_NAME);
        if (ok) await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            reply("❌ Video download failed! Try again later.");
        }
    } catch (e) { reply("❌ Video download failed! Try again later."); }
});

cmd({
    pattern: "yts",
    desc: "Search YouTube videos",
    category: "download",
    react: "🔍",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        const BOT_NAME = getBotName(userConfig);
        if (!text) return reply("🔍 Please provide a search query.\n\nExample: `.yts Alone Marshmello`");

        let results = null;

        try {
            const { default: yts } = await import('yt-search');
            const s = await yts(text);
            if (s?.videos?.length) results = s.videos.slice(0, 10);
        } catch (_) {}

        if (!results) {
            try {
                const apiUrl = `${Jawi2}/yts?q=${encodeURIComponent(text)}&key=${API_KEY}`;
                const { data } = await axios.get(apiUrl, { timeout: YTS_TIMEOUT });
                if (data?.status && data?.results?.length) {
                    results = data.results.slice(0, 10).map(mapApiResultToVid);
                }
            } catch (_) {}
        }

        if (!results?.length) return reply("❌ No results found!");

        let list = `*╭┈───〔 ${toSmallCaps('YouTube Search')} 〕┈───⊷*\n*┋ 🔍 Query:* ${text}\n*╰───────────────────⊷*\n\n`;

        results.forEach((v, i) => {
            list += `*${i + 1}.* ${v.title}\n`;
            list += `   ⏰ ${v.timestamp} | 👀 ${v.viewsText || v.views?.toLocaleString() || 'N/A'}\n`;
            list += `   🔗 ${v.url}\n\n`;
        });

        list += `> Powered by ${BOT_NAME}`;

        await conn.sendMessage(from, {
            image: { url: results[0].thumbnail },
            caption: list
        }, { quoted: mek });

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (e) {
        reply("❌ Search Failed!");
    }
});