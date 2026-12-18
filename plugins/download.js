import { cmd } from '../command.js';
import config from '../config.js';
import axios from 'axios';
import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);

// Build a SAFE, short filename (fixes ENAMETOOLONG)
function safeFileName(raw, fallbackExt = '') {
    let name = (raw || '').trim();
    name = name.split('?')[0].split('#')[0];
    name = name.replace(/[^\w.\-]/g, '_');
    name = name.replace(/^[._]+/, '');
    if (name.length > 80) {
        const ext = path.extname(name).slice(0, 10);
        name = name.slice(0, 80 - ext.length) + ext;
    }
    if (!name || name === '_' || name === '.') {
        name = `file_${Date.now()}${fallbackExt}`;
    }
    return name;
}

// Guess MIME from file extension only (no magic bytes / no hex)
function mimeFromExt(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const mimeTypes = {
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
        '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp',
        '.mp4': 'video/mp4', '.mkv': 'video/x-matroska', '.webm': 'video/webm',
        '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
        '.pdf': 'application/pdf', '.zip': 'application/zip',
        '.rar': 'application/x-rar-compressed',
        '.apk': 'application/vnd.android.package-archive', '.txt': 'text/plain'
    };
    return mimeTypes[ext] || 'application/octet-stream';
}

async function downloadToDisk(url, fileName) {
    const safeName = safeFileName(fileName);
    const tempPath = path.join(os.tmpdir(), `dl_${Date.now()}_${safeName}`);

    const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream',
        timeout: 180000,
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

async function safeRemove(filePath, retries = 5, delayMs = 1000) {
    if (!filePath) return;
    for (let i = 0; i < retries; i++) {
        try {
            await fsp.rm(filePath, { force: true, recursive: true });
            return;
        } catch (e) {
            if (i === retries - 1) console.error('Cleanup failed:', e.message);
            else await new Promise(r => setTimeout(r, delayMs));
        }
    }
}

cmd({
    pattern: "dl",
    alias: ["down", "download", "downurl"],
    desc: "Download any direct file URL (disk-based)",
    category: "download",
    react: "⬇️",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    let tempPath = null;
    try {
        if (!text) return await reply("❌ Please provide a direct download URL!");

        const DESCRIPTION = userConfig?.DESCRIPTION || config.DESCRIPTION || "";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const url = text.replace(/^[.\/#!]?\w+\s+/i, "").trim();
        if (!url) return await reply("❌ Please provide a direct download URL!");

        try { new URL(url); } catch { throw new Error("Invalid URL format"); }

        // ---- Best-effort header fetch (no size check) ----
        const headResponse = await axios.head(url, { timeout: 8000 }).catch(() => null);
        let contentType = headResponse?.headers['content-type'];

        // Extract a *short* raw filename from URL path, then sanitize
        const rawLast = decodeURIComponent((url.split('/').pop() || '').split('?')[0]);
        const fileName = safeFileName(rawLast, '');

        // ---- Download to disk ----
        tempPath = await downloadToDisk(url, fileName);
        await fsp.stat(tempPath);

        // ---- Fallback MIME by extension (no magic-byte sniffing) ----
        if (!contentType || contentType === 'application/octet-stream') {
            contentType = mimeFromExt(fileName);
        }

        // ---- Send based on type ----
        if (contentType.startsWith('image/')) {
            await conn.sendMessage(from, {
                image: { url: tempPath },
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        } else if (contentType.startsWith('video/')) {
            await conn.sendMessage(from, {
                video: { url: tempPath },
                caption: `> ${DESCRIPTION}`,
                mimetype: contentType,
                fileName
            }, { quoted: mek });
        } else if (contentType.startsWith('audio/')) {
            await conn.sendMessage(from, {
                audio: { url: tempPath },
                mimetype: contentType,
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        } else {
            await conn.sendMessage(from, {
                document: { url: tempPath },
                fileName,
                mimetype: contentType,
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        }

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        console.error("Download error:", error);
        await reply(`❌ Failed to download.\n\n*Error:* ${error.message}`);
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
    } finally {
        // Let Baileys finish reading from disk, then delete temp file
        await new Promise(r => setTimeout(r, 1500));
        await safeRemove(tempPath);
    }
});

cmd({
    pattern: "dl2",
    desc: "Download any direct file URL",
    category: "download",
    react: "⬇️",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, userConfig }) => {
    try {
        if (!text) return await reply("❌ Please provide a direct download URL!");

        const DESCRIPTION = userConfig?.DESCRIPTION || config.DESCRIPTION || "";
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const url = text.replace(/^[.\/#!]?\w+\s+/i, "").trim();
        if (!url) return await reply("❌ Please provide a direct download URL!");

        try { new URL(url); } catch { throw new Error("Invalid URL format"); }

        const headResponse = await axios.head(url, { timeout: 8000 }).catch(() => null);
        let contentType = headResponse?.headers['content-type'];

        const rawLast = decodeURIComponent((url.split('/').pop() || '').split('?')[0]);
        const fileName = safeFileName(rawLast, '');

        // ---- Fallback MIME by extension (no magic-byte sniffing) ----
        if (!contentType || contentType === 'application/octet-stream') {
            contentType = mimeFromExt(fileName);
        }

        // ---- Send based on type (no disk) ----
        if (contentType.startsWith('image/')) {
            await conn.sendMessage(from, {
                image: { url },
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        } else if (contentType.startsWith('video/')) {
            await conn.sendMessage(from, {
                video: { url },
                caption: `> ${DESCRIPTION}`,
                mimetype: contentType,
                fileName
            }, { quoted: mek });
        } else if (contentType.startsWith('audio/')) {
            await conn.sendMessage(from, {
                audio: { url },
                mimetype: contentType,
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        } else {
            // Documents: download into RAM and send
            const response = await axios({
                method: 'GET',
                url,
                responseType: 'arraybuffer',
                timeout: 0,
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            });
            const buffer = Buffer.from(response.data);
            await conn.sendMessage(from, {
                document: buffer,
                fileName,
                mimetype: contentType,
                caption: `> ${DESCRIPTION}`
            }, { quoted: mek });
        }

        await conn.sendMessage(from, { react: { text: '✅', key: m.key } });
    } catch (error) {
        console.error("Download error:", error);
        await reply(`❌ Failed to download.\n\n*Error:* ${error.message}`);
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
    }
});
