import { cmd } from '../command.js';
import config from '../config.js';
import axios from 'axios';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'url';
import { Pubg } from '../lib/helper.js';
import { File } from 'megajs';

// ⭐ Unified converter from lib/index.js
import { converter } from '../lib/index.js';

const __filename = fileURLToPath(import.meta.url);

const SIZE_LIMIT_MB = 150;

async function downloadToDisk(url, ext) {
    const tempPath = path.join(os.tmpdir(), `dl_${Date.now()}.${ext}`);
    const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream',
        timeout: 300000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
    });
    const writer = fs.createWriteStream(tempPath);
    response.data.pipe(writer);
    await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
        response.data.on('error', reject);
    });
    return tempPath;
}

async function sendBySize(conn, from, mek, videoUrl, title, format, BOT_NAME, quality) {
    const ext = format || 'mp4';
    const mimetype = 'video/mp4';
    let tempPath = null;
    try {
        tempPath = await downloadToDisk(videoUrl, ext);
        const stats = fs.statSync(tempPath);
        const fileSizeMB = stats.size / (1024 * 1024);

        if (fileSizeMB <= SIZE_LIMIT_MB) {
            await conn.sendMessage(from, {
                video: fs.readFileSync(tempPath),
                mimetype: mimetype,
                fileName: `${title}.${ext}`,
                caption: `📶 *Facebook Downloader*\n\n- ❤‍🩹 *Quality*: ${quality}\n\n> Powered by ${BOT_NAME}`
            }, { quoted: mek });
        } else {
            await conn.sendMessage(from, {
                document: fs.readFileSync(tempPath),
                mimetype: mimetype,
                fileName: `${title}.${ext}`,
                caption: `📶 *Facebook Downloader*\n\n- 📄 *Video Document* (>${SIZE_LIMIT_MB}MB)\n- ❤‍🩹 *Quality*: ${quality}\n\n> Powered by ${BOT_NAME}`
            }, { quoted: mek });
        }
        if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return true;
    } catch (error) {
        if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return false;
    }
}

async function TikJawi(ttUrl) {
    try {
        const apiUrl = `https://tikwm.com/api/?url=${encodeURIComponent(ttUrl)}&hd=1`;
        const { data } = await axios.get(apiUrl, { timeout: 20000 });
        if (data?.code === 0 && data?.data) {
            const res = data.data;
            const videoUrl = res.play || res.wmplay;
            if (!videoUrl) return null;
            return {
                videoUrl,
                title: res.title || 'N/A',
                author: res.author?.nickname || res.author?.unique_id || 'N/A',
                images: Array.isArray(res.images) && res.images.length > 0 ? res.images : null
            };
        }
        return null;
    } catch (e) {
        return null;
    }
}

// ==================== INSTAGRAM ====================
cmd({
    pattern: "ig",
    react: "⬇️",
    desc: "Download Instagram videos/reels",
    category: "download",
    use: ".ig <Instagram link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('instagram.com/')) {
            return reply("⚠️ *Invalid Instagram link.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Instagram link format.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        const igUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://api.nexray.eu.cc/downloader/v1/instagram?url=${encodeURIComponent(igUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                    const item = data.result[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const apiUrl = `https://api-aswin-sparky.koyeb.app/api/downloader/igdl?url=${igUrl}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.data) && data.data[0]?.url) {
                    const item = data.data.find(v => v.type === 'video') || data.data[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/igdl?url=${igUrl}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "insta",
    react: "⬇️",
    desc: "Download Instagram videos/reels",
    category: "download",
    use: ".insta <Instagram link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('instagram.com/')) {
            return reply("⚠️ *Invalid Instagram link.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Instagram link format.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        const igUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://api.nexray.eu.cc/downloader/v1/instagram?url=${encodeURIComponent(igUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                    const item = data.result[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const apiUrl = `https://api-aswin-sparky.koyeb.app/api/downloader/igdl?url=${igUrl}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.data) && data.data[0]?.url) {
                    const item = data.data.find(v => v.type === 'video') || data.data[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/igdl?url=${igUrl}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "Instagram",
    react: "⬇️",
    desc: "Download Instagram videos/reels",
    category: "download",
    use: ".Instagram <Instagram link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('instagram.com/')) {
            return reply("⚠️ *Invalid Instagram link.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Instagram link format.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        const igUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://api.nexray.eu.cc/downloader/v1/instagram?url=${encodeURIComponent(igUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                    const item = data.result[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const apiUrl = `https://api-aswin-sparky.koyeb.app/api/downloader/igdl?url=${igUrl}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.data) && data.data[0]?.url) {
                    const item = data.data.find(v => v.type === 'video') || data.data[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/igdl?url=${igUrl}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "igdl",
    react: "⬇️",
    desc: "Download Instagram videos/reels",
    category: "download",
    use: ".igdl <Instagram link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('instagram.com/')) {
            return reply("⚠️ *Invalid Instagram link.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Instagram link format.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        const igUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://api.nexray.eu.cc/downloader/v1/instagram?url=${encodeURIComponent(igUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                    const item = data.result[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const apiUrl = `https://api-aswin-sparky.koyeb.app/api/downloader/igdl?url=${igUrl}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.data) && data.data[0]?.url) {
                    const item = data.data.find(v => v.type === 'video') || data.data[0];
                    if (item?.url) {
                        try {
                            if (item.type === 'video') {
                                await conn.sendMessage(from, {
                                    video: { url: item.url },
                                    mimetype: 'video/mp4',
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            } else {
                                await conn.sendMessage(from, {
                                    image: { url: item.url },
                                    caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                                }, { quoted: mek });
                            }
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/igdl?url=${igUrl}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *Instagram Downloader*\n\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "igmp3",
    alias: ["instamp3", "instaaudio", "igaudio"],
    react: "🎵",
    desc: "Extract audio from Instagram video/reel",
    category: "download",
    use: ".igmp3 <Instagram URL>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text }) => {
    try {
        if (!text || !text.includes('instagram.com/')) {
            return reply("⚠️ *Invalid Instagram link.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Instagram link format.*\n\nMake sure it looks like:\nhttps://www.instagram.com/reel/xxxxx");
        const igUrl = match[0];

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;

        if (!videoUrl) {
            try {
                const apiUrl = `https://api.nexray.eu.cc/downloader/v1/instagram?url=${encodeURIComponent(igUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.result)) {
                    const v = data.result.find(v => v.type === 'video');
                    if (v?.url) videoUrl = v.url;
                }
            } catch (e) {}
        }

        if (!videoUrl) {
            try {
                const apiUrl = `https://api-aswin-sparky.koyeb.app/api/downloader/igdl?url=${igUrl}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && Array.isArray(data?.data)) {
                    const item = data.data.find(v => v.type === 'video');
                    if (item?.url) videoUrl = item.url;
                }
            } catch (e) {}
        }

        if (!videoUrl) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/igdl?url=${igUrl}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 25000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) videoUrl = mediaUrl;
                }
            } catch (e) {}
        }

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        let videoBuffer;
        try {
            const videoResponse = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 60000 });
            videoBuffer = Buffer.from(videoResponse.data);
        } catch (e) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Failed to download video source*");
        }

        await conn.sendMessage(from, { react: { text: '🔧', key: m.key } });
        // ⭐ converter.toAudio from lib/index.js
        const audioBuffer = await converter.toAudio(videoBuffer, 'mp4');

        await conn.sendMessage(from, {
            audio: audioBuffer,
            mimetype: 'audio/mpeg',
            ptt: false
        }, { quoted: mek });

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

// ==================== TIKTOK ====================
cmd({
    pattern: "tiktok",
    react: "⬇️",
    desc: "Download TikTok videos",
    category: "download",
    use: ".tiktok <TikTok link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('tiktok.com')) {
            return reply("⚠️ *Invalid TikTok link.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx\nor\nhttps://www.tiktok.com/@user/video/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid TikTok link format.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx");
        const ttUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://jawad-tech.vercel.app/download/tiktok?url=${encodeURIComponent(ttUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: data.result },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/tt?url=${encodeURIComponent(ttUrl)}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            const res = await TikJawi(ttUrl);
            if (res) {
                if (res.images && res.images.length > 0) {
                    try {
                        let index = 1;
                        for (const img of res.images) {
                            await conn.sendMessage(from, {
                                image: { url: img },
                                caption: `📶 *TikTok Slides*\n\n- 🖼️ *Slide:* ${index} / ${res.images.length}\n- 📝 *Title:* ${res.title}\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            index++;
                        }
                        success = true;
                    } catch (e) {}
                } else {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: res.videoUrl },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${res.title}\n- 👤 *Author*: ${res.author}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            }
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "tt",
    react: "⬇️",
    desc: "Download TikTok videos",
    category: "download",
    use: ".tt <TikTok link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('tiktok.com')) {
            return reply("⚠️ *Invalid TikTok link.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx\nor\nhttps://www.tiktok.com/@user/video/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid TikTok link format.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx");
        const ttUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://jawad-tech.vercel.app/download/tiktok?url=${encodeURIComponent(ttUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: data.result },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/tt?url=${encodeURIComponent(ttUrl)}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            const res = await TikJawi(ttUrl);
            if (res) {
                if (res.images && res.images.length > 0) {
                    try {
                        let index = 1;
                        for (const img of res.images) {
                            await conn.sendMessage(from, {
                                image: { url: img },
                                caption: `📶 *TikTok Slides*\n\n- 🖼️ *Slide:* ${index} / ${res.images.length}\n- 📝 *Title:* ${res.title}\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            index++;
                        }
                        success = true;
                    } catch (e) {}
                } else {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: res.videoUrl },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${res.title}\n- 👤 *Author*: ${res.author}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            }
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "ttdl",
    react: "⬇️",
    desc: "Download TikTok videos",
    category: "download",
    use: ".ttdl <TikTok link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('tiktok.com')) {
            return reply("⚠️ *Invalid TikTok link.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx\nor\nhttps://www.tiktok.com/@user/video/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid TikTok link format.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx");
        const ttUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://jawad-tech.vercel.app/download/tiktok?url=${encodeURIComponent(ttUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: data.result },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/tt?url=${encodeURIComponent(ttUrl)}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            const res = await TikJawi(ttUrl);
            if (res) {
                if (res.images && res.images.length > 0) {
                    try {
                        let index = 1;
                        for (const img of res.images) {
                            await conn.sendMessage(from, {
                                image: { url: img },
                                caption: `📶 *TikTok Slides*\n\n- 🖼️ *Slide:* ${index} / ${res.images.length}\n- 📝 *Title:* ${res.title}\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            index++;
                        }
                        success = true;
                    } catch (e) {}
                } else {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: res.videoUrl },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${res.title}\n- 👤 *Author*: ${res.author}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            }
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "TikTok",
    react: "⬇️",
    desc: "Download TikTok videos",
    category: "download",
    use: ".TikTok <TikTok link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || !text.includes('tiktok.com')) {
            return reply("⚠️ *Invalid TikTok link.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx\nor\nhttps://www.tiktok.com/@user/video/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid TikTok link format.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx");
        const ttUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let success = false;

        if (!success) {
            try {
                const apiUrl = `https://jawad-tech.vercel.app/download/tiktok?url=${encodeURIComponent(ttUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: data.result },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            } catch (e) {}
        }

        if (!success) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/tt?url=${encodeURIComponent(ttUrl)}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) {
                        try {
                            await conn.sendMessage(from, {
                                video: { url: mediaUrl },
                                mimetype: 'video/mp4',
                                caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${data.metadata?.title || 'N/A'}\n- 👤 *Author*: ${data.metadata?.author || 'N/A'}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            success = true;
                        } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!success) {
            const res = await TikJawi(ttUrl);
            if (res) {
                if (res.images && res.images.length > 0) {
                    try {
                        let index = 1;
                        for (const img of res.images) {
                            await conn.sendMessage(from, {
                                image: { url: img },
                                caption: `📶 *TikTok Slides*\n\n- 🖼️ *Slide:* ${index} / ${res.images.length}\n- 📝 *Title:* ${res.title}\n\n> Powered by ${BOT_NAME}`
                            }, { quoted: mek });
                            index++;
                        }
                        success = true;
                    } catch (e) {}
                } else {
                    try {
                        await conn.sendMessage(from, {
                            video: { url: res.videoUrl },
                            mimetype: 'video/mp4',
                            caption: `📶 *TikTok Downloader*\n\n- 📝 *Title*: ${res.title}\n- 👤 *Author*: ${res.author}\n- ❤‍🩹 *Quality*: HD\n\n> Powered by ${BOT_NAME}`
                        }, { quoted: mek });
                        success = true;
                    } catch (e) {}
                }
            }
        }

        if (success) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "ttmp3",
    alias: ["tiktokmp3", "ttaudio", "tiktokaudio"],
    react: "🎵",
    desc: "Extract audio from TikTok video",
    category: "download",
    use: ".ttmp3 <TikTok URL>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text }) => {
    try {
        if (!text || !text.includes('tiktok.com')) {
            return reply("⚠️ *Invalid TikTok link.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx\nor\nhttps://www.tiktok.com/@user/video/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid TikTok link format.*\n\nMake sure it looks like:\nhttps://vt.tiktok.com/xxxxx");
        const ttUrl = match[0];

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;

        if (!videoUrl) {
            try {
                const apiUrl = `https://jawad-tech.vercel.app/download/tiktok?url=${encodeURIComponent(ttUrl)}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) videoUrl = data.result;
            } catch (e) {}
        }

        if (!videoUrl) {
            try {
                const base = 'https://xjawadtech.vercel.app';
                const apiUrl = `${base}/tt?url=${encodeURIComponent(ttUrl)}&key=${Pubg}`;
                const { data } = await axios.get(apiUrl, { timeout: 20000 });
                if (data?.status === true && data?.result) {
                    const mediaUrl = Array.isArray(data.result) ? data.result[0] : data.result;
                    if (typeof mediaUrl === 'string' && mediaUrl) videoUrl = mediaUrl;
                }
            } catch (e) {}
        }

        if (!videoUrl) {
            const res = await TikJawi(ttUrl);
            if (res?.videoUrl) videoUrl = res.videoUrl;
        }

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        let videoBuffer;
        try {
            const videoResponse = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 60000 });
            videoBuffer = Buffer.from(videoResponse.data);
        } catch (e) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Failed to download video source*");
        }

        await conn.sendMessage(from, { react: { text: '🔧', key: m.key } });
        // ⭐ converter.toAudio from lib/index.js
        const audioBuffer = await converter.toAudio(videoBuffer, 'mp4');

        await conn.sendMessage(from, {
            audio: audioBuffer,
            mimetype: 'audio/mpeg',
            ptt: false
        }, { quoted: mek });

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

// ==================== FACEBOOK ====================
cmd({
    pattern: "facebook",
    react: "⬇️",
    desc: "Download Facebook videos",
    category: "download",
    use: ".facebook <Facebook link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || (!text.includes('facebook.com') && !text.includes('fb.watch') && !text.includes('fb.com'))) {
            return reply("⚠️ *Invalid Facebook link.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx\nor\nhttps://fb.watch/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Facebook link format.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx");
        const fbUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;
        let qualityLabel = 'HD';

        try {
            const apiUrl = `https://jawad-tech.vercel.app/downloader?url=${encodeURIComponent(fbUrl)}`;
            const { data } = await axios.get(apiUrl, { timeout: 20000 });

            if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                const hd = data.result.find(v => v.quality === 'HD');
                const sd = data.result.find(v => v.quality === 'SD');
                const pick = hd || sd || data.result[0];
                if (pick?.url) {
                    videoUrl = pick.url;
                    qualityLabel = pick.quality || 'HD';
                }
            }
        } catch (e) {}

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        const sent = await sendBySize(conn, from, mek, videoUrl, `Facebook_${Date.now()}`, 'mp4', BOT_NAME, qualityLabel);

        if (sent) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "fb",
    react: "⬇️",
    desc: "Download Facebook videos",
    category: "download",
    use: ".fb <Facebook link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || (!text.includes('facebook.com') && !text.includes('fb.watch') && !text.includes('fb.com'))) {
            return reply("⚠️ *Invalid Facebook link.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx\nor\nhttps://fb.watch/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Facebook link format.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx");
        const fbUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;
        let qualityLabel = 'HD';

        try {
            const apiUrl = `https://jawad-tech.vercel.app/downloader?url=${encodeURIComponent(fbUrl)}`;
            const { data } = await axios.get(apiUrl, { timeout: 20000 });

            if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                const hd = data.result.find(v => v.quality === 'HD');
                const sd = data.result.find(v => v.quality === 'SD');
                const pick = hd || sd || data.result[0];
                if (pick?.url) {
                    videoUrl = pick.url;
                    qualityLabel = pick.quality || 'HD';
                }
            }
        } catch (e) {}

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        const sent = await sendBySize(conn, from, mek, videoUrl, `Facebook_${Date.now()}`, 'mp4', BOT_NAME, qualityLabel);

        if (sent) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "fbdl",
    react: "⬇️",
    desc: "Download Facebook videos",
    category: "download",
    use: ".fbdl <Facebook link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || (!text.includes('facebook.com') && !text.includes('fb.watch') && !text.includes('fb.com'))) {
            return reply("⚠️ *Invalid Facebook link.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx\nor\nhttps://fb.watch/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Facebook link format.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx");
        const fbUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;
        let qualityLabel = 'HD';

        try {
            const apiUrl = `https://jawad-tech.vercel.app/downloader?url=${encodeURIComponent(fbUrl)}`;
            const { data } = await axios.get(apiUrl, { timeout: 20000 });

            if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                const hd = data.result.find(v => v.quality === 'HD');
                const sd = data.result.find(v => v.quality === 'SD');
                const pick = hd || sd || data.result[0];
                if (pick?.url) {
                    videoUrl = pick.url;
                    qualityLabel = pick.quality || 'HD';
                }
            }
        } catch (e) {}

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        const sent = await sendBySize(conn, from, mek, videoUrl, `Facebook_${Date.now()}`, 'mp4', BOT_NAME, qualityLabel);

        if (sent) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "Facebook",
    react: "⬇️",
    desc: "Download Facebook videos",
    category: "download",
    use: ".Facebook <Facebook link>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text, userConfig }) => {
    try {
        if (!text || (!text.includes('facebook.com') && !text.includes('fb.watch') && !text.includes('fb.com'))) {
            return reply("⚠️ *Invalid Facebook link.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx\nor\nhttps://fb.watch/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Facebook link format.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx");
        const fbUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;
        let qualityLabel = 'HD';

        try {
            const apiUrl = `https://jawad-tech.vercel.app/downloader?url=${encodeURIComponent(fbUrl)}`;
            const { data } = await axios.get(apiUrl, { timeout: 20000 });

            if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                const hd = data.result.find(v => v.quality === 'HD');
                const sd = data.result.find(v => v.quality === 'SD');
                const pick = hd || sd || data.result[0];
                if (pick?.url) {
                    videoUrl = pick.url;
                    qualityLabel = pick.quality || 'HD';
                }
            }
        } catch (e) {}

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        const sent = await sendBySize(conn, from, mek, videoUrl, `Facebook_${Date.now()}`, 'mp4', BOT_NAME, qualityLabel);

        if (sent) {
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } else {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

cmd({
    pattern: "fbmp3",
    alias: ["facebookmp3", "fbaudio", "facebookaudio"],
    react: "🎵",
    desc: "Extract audio from Facebook video",
    category: "download",
    use: ".fbmp3 <Facebook URL>",
    filename: __filename
}, async (conn, mek, m, { from, reply, text }) => {
    try {
        if (!text || (!text.includes('facebook.com') && !text.includes('fb.watch') && !text.includes('fb.com'))) {
            return reply("⚠️ *Invalid Facebook link.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx\nor\nhttps://fb.watch/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Facebook link format.*\n\nMake sure it looks like:\nhttps://www.facebook.com/share/r/xxxxx");
        const fbUrl = match[0];

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        let videoUrl = null;

        try {
            const apiUrl = `https://jawad-tech.vercel.app/downloader?url=${encodeURIComponent(fbUrl)}`;
            const { data } = await axios.get(apiUrl, { timeout: 20000 });

            if (data?.status === true && Array.isArray(data?.result) && data.result.length > 0) {
                const hd = data.result.find(v => v.quality === 'HD');
                const sd = data.result.find(v => v.quality === 'SD');
                const pick = hd || sd || data.result[0];
                if (pick?.url) videoUrl = pick.url;
            }
        } catch (e) {}

        if (!videoUrl) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        await conn.sendMessage(from, { react: { text: '⬇️', key: m.key } });

        let videoBuffer;
        try {
            const videoResponse = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 60000 });
            videoBuffer = Buffer.from(videoResponse.data);
        } catch (e) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Failed to download video source*");
        }

        await conn.sendMessage(from, { react: { text: '🔧', key: m.key } });
        // ⭐ converter.toAudio from lib/index.js
        const audioBuffer = await converter.toAudio(videoBuffer, 'mp4');

        await conn.sendMessage(from, {
            audio: audioBuffer,
            mimetype: 'audio/mpeg',
            ptt: false
        }, { quoted: mek });

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

// ==================== PINTEREST ====================
cmd({
    pattern: "img",
    alias: ["pinsearch", "pinterest"],
    react: "🖼️",
    desc: "Search Pinterest images",
    category: "search",
    use: ".img <query>",
    filename: __filename
}, async (conn, mek, m, { from, text, reply }) => {
    try {
        if (!text) return reply("🖼️ Please provide a search query.\n\nExample: `.img Bhai kasa ho`");
        const query = text.trim();

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const apiUrl = `https://api.nexray.eu.cc/search/pinterest?q=${encodeURIComponent(query)}`;
        const { data } = await axios.get(apiUrl, { timeout: 25000 });

        if (!data?.status || !Array.isArray(data?.result) || data.result.length === 0) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ *No results found for that query.*");
        }

        const results = data.result;
        const selectedImages = results
            .sort(() => 0.5 - Math.random())
            .slice(0, 5);

        for (const imageUrl of selectedImages) {
            if (imageUrl.images_url) {
                await conn.sendMessage(
                    from,
                    {
                        image: { url: imageUrl.images_url },
                        caption: `📷 Result for: ${query}\n> © Powered by JawadTechX`
                    },
                    { quoted: mek }
                );
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        await conn.sendMessage(from, { react: { text: '✅', key: mek.key } });
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("❌ *Failed to fetch Pinterest results. Please try again.*");
    }
});

cmd({
    pattern: "pindl",
    alias: ["pinterestdl", "pindownload"],
    react: "📌",
    desc: "Download Pinterest video/image",
    category: "download",
    use: ".pindl <Pinterest URL>",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        if (!text || (!text.includes('pin.it') && !text.includes('pinterest.com'))) {
            return reply("⚠️ *Invalid Pinterest link.*\n\nMake sure it looks like:\nhttps://pin.it/xxxxx\nor\nhttps://www.pinterest.com/pin/xxxxx");
        }
        const match = text.match(/https?:\/\/(?:www\.)?(?:pin\.it|pinterest\.com)\/[^\s]+/i);
        if (!match) return reply("⚠️ *Invalid Pinterest link format.*");
        const pinUrl = match[0];

        const BOT_NAME = userConfig?.BOT_NAME || config.BOT_NAME || "Bot";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const base = 'https://xjawadtech.vercel.app';
        const apiUrl = `${base}/pindl?url=${encodeURIComponent(pinUrl)}&key=${Pubg}`;
        const { data } = await axios.get(apiUrl, { timeout: 25000 });

        if (data?.status !== true || !data?.result) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }

        const mediaUrl = data.result;
        const type = data.type;
        const title = data.metadata?.title || 'N/A';
        const author = data.metadata?.author || 'N/A';
        const caption = `📌 *Pinterest Downloader*\n\n- 📝 *Title*: ${title}\n- 👤 *Author*: ${author}\n\n> Powered by ${BOT_NAME}`;

        try {
            if (type === 'video') {
                await conn.sendMessage(from, {
                    document: { url: mediaUrl },
                    mimetype: 'video/mp4',
                    fileName: `pinterest_${Date.now()}.mp4`,
                    caption
                }, { quoted: mek });
            } else {
                await conn.sendMessage(from, {
                    image: { url: mediaUrl },
                    caption
                }, { quoted: mek });
            }

            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } catch (sendErr) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("> ❌ *Download Failed Please Try Again*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("> ❌ *Download Failed Please Try Again*");
    }
});

// ==================== MEGA ====================
cmd({
    pattern: "megadl",
    alias: ["mega", "meganz"],
    react: "📦",
    desc: "Download ZIP or any file from Mega.nz",
    category: "download",
    use: '.megadl <mega file link>',
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        if (!text) return reply("📦 Please provide a Mega.nz file link.\n\nExample: `.megadl https://mega.nz/file/xxxx#key`");

        const DESCRIPTION = userConfig?.DESCRIPTION || config.DESCRIPTION || "";

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const file = File.fromURL(text);
        const data = await new Promise((resolve, reject) => {
            file.download((err, data) => {
                if (err) reject(err);
                else resolve(data);
            });
        });

        const savePath = path.join(os.tmpdir(), file.name || "mega_file.zip");
        fs.writeFileSync(savePath, data);

        await conn.sendMessage(from, {
            document: fs.readFileSync(savePath),
            fileName: file.name || "JawadTechX.zip",
            mimetype: "application/zip",
            caption: `📦 Downloaded from Mega NZ\n\n> ${DESCRIPTION}`
        }, { quoted: mek });

        fs.unlinkSync(savePath);
        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("❌ Failed to download file from Mega.nz. Make sure the link is valid and file is accessible.");
    }
});

// ==================== APK ====================
cmd({
    pattern: "apk",
    alias: ["apkdl"],
    react: "📱",
    desc: "Download APK file",
    category: "download",
    use: ".apk <app name>",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        if (!text) return reply("📱 Please provide an app name.\n\nExample: `.apk whatsapp`");

        const DESCRIPTION = userConfig?.DESCRIPTION || config.DESCRIPTION || "";

        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const apiUrl = `http://ws75.aptoide.com/api/7/apps/search/query=${encodeURIComponent(text)}/limit=1`;
        const response = await axios.get(apiUrl);
        const data = response.data;

        if (!data || !data.datalist || !data.datalist.list || data.datalist.list.length === 0) {
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            return reply("❌ *App not found. Please try another name.*");
        }

        const app = data.datalist.list[0];
        const sizeInMB = (app.size / (1024 * 1024)).toFixed(2);

        const caption = `✅ *APK Downloaded Successfully*\n\n📱 *App:* ${app.name}\n📦 *Size:* ${sizeInMB} MB\n\n> ${DESCRIPTION}`;

        let tempPath = null;
        try {
            tempPath = await downloadToDisk(app.file.path_alt, 'apk');
            await conn.sendMessage(from, {
                document: fs.readFileSync(tempPath),
                mimetype: "application/vnd.android.package-archive",
                fileName: `${app.name}.apk`,
                caption: caption
            }, { quoted: mek });
            if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
            await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
        } catch (e) {
            if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
            await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
            reply("❌ *An error occurred while fetching the APK. Please try again later.*");
        }
    } catch (error) {
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply("❌ *An error occurred while fetching the APK. Please try again later.*");
    }
});