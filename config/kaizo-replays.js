'use strict';

/**
 * Replays for the Kaizo server, saved and served by this server instead of
 * replay.pokemonshowdown.com (which only accepts replays from registered servers).
 *
 * Replays are saved as files in logs/kaizo-replays and shown at /replays/<id>,
 * using this server's own copy of the client so Kaizo moves and items display.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.resolve(__dirname, '../logs/kaizo-replays');
const INDEX_FILE = path.join(DATA_DIR, 'index.json');
const REPLAY_PATH = /^\/replays\/?(?:([a-z0-9-]+?)(?:\.(json|log))?)?$/;
const ID_PATTERN = /^[a-z0-9]+-[0-9]+$/;
const RECENT_COUNT = 50;

/** private: 0 = public, 1 = private (needs the password), 2 = unlisted, 10 = autosaved */
function isListed(replay) {
	return replay.private === 0;
}

function escapeHTML(text) {
	return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function toID(text) {
	return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function replayFile(id) {
	return path.join(DATA_DIR, `${id}.json`);
}

function writeFileAtomic(file, contents) {
	const tmp = `${file}.${process.pid}.tmp`;
	fs.writeFileSync(tmp, contents);
	fs.renameSync(tmp, file);
}

function loadIndex() {
	try {
		return JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
	} catch (e) {
		if (e.code === 'ENOENT') return [];
		throw e;
	}
}

function loadReplay(id) {
	if (!ID_PATTERN.test(id)) return null;
	try {
		return JSON.parse(fs.readFileSync(replayFile(id), 'utf8'));
	} catch (e) {
		if (e.code === 'ENOENT') return null;
		throw e;
	}
}

/**
 * Saves a replay, replacing an earlier upload of the same battle.
 * Takes what Replays.add takes and, like it, returns the id to link to.
 */
exports.add = async function (replay) {
	if (!ID_PATTERN.test(replay.id)) throw new Error(`Invalid replay id: ${replay.id}`);
	await fs.promises.mkdir(DATA_DIR, { recursive: true });
	const old = loadReplay(replay.id);
	const saved = {
		id: replay.id,
		format: replay.format,
		players: replay.players,
		log: replay.log,
		inputlog: replay.inputlog || null,
		rating: replay.rating || null,
		private: replay.private,
		password: replay.password || null,
		uploadtime: old?.uploadtime || replay.uploadtime,
	};
	writeFileAtomic(replayFile(saved.id), JSON.stringify(saved));

	const index = loadIndex().filter(entry => entry.id !== saved.id);
	index.push({
		id: saved.id, format: saved.format, players: saved.players,
		uploadtime: saved.uploadtime, private: saved.private,
	});
	writeFileAtomic(INDEX_FILE, JSON.stringify(index));
	return saved.id + (saved.password ? `-${saved.password}pw` : '');
};

function replayPage(replay, fullid) {
	const title = `${replay.format} replay: ${replay.players.join(' vs. ')}`;
	const log = replay.log.replace(/\//g, '\\/');
	const players = replay.players.map(escapeHTML).join(' vs. ');
	const uploaded = new Date(replay.uploadtime * 1000).toUTCString();
	return `<!DOCTYPE html>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width" />
<title>${escapeHTML(title)}</title>
<style>
html,body {font-family:Verdana, sans-serif;font-size:10pt;margin:0;padding:0;}body{padding:12px 0;}
.wrapper {max-width:1180px;margin:0 auto;}
.replay-header {text-align:center;margin:0 10px 12px;} .replay-header a {color:inherit;}
.battle-log {font-family:Verdana, sans-serif;font-size:10pt;}
.battle-log-inline {border:1px solid #AAAAAA;background:#EEF2F5;color:black;max-width:640px;margin:0 auto 80px;padding-bottom:5px;}
.battle-log .inner {padding:4px 8px 0px 8px;} .battle-log .inner-preempt {padding:0 8px 4px 8px;}
.battle-log .inner-after {margin-top:0.5em;} .battle-log h2 {margin:0.5em -8px;padding:4px 8px;border:1px solid #AAAAAA;background:#E0E7EA;border-left:0;border-right:0;font-family:Verdana, sans-serif;font-size:13pt;}
.battle-log .chat {vertical-align:middle;padding:3px 0 3px 0;font-size:8pt;} .battle-log .chat strong {color:#40576A;} .battle-log .chat em {padding:1px 4px 1px 3px;color:#000000;font-style:normal;}
.chat.mine {background:rgba(0,0,0,0.05);margin-left:-8px;margin-right:-8px;padding-left:8px;padding-right:8px;}
.spoiler {color:#BBBBBB;background:#BBBBBB;padding:0px 3px;} .spoiler:hover, .spoiler:active, .spoiler-shown {color:#000000;background:#E2E2E2;padding:0px 3px;}
.spoiler a {color:#BBBBBB;} .spoiler:hover a, .spoiler:active a, .spoiler-shown a {color:#2288CC;}
.chat code, .chat .spoiler:hover code, .chat .spoiler:active code, .chat .spoiler-shown code {border:1px solid #C0C0C0;background:#EEEEEE;color:black;padding:0 2px;}
.chat .spoiler code {border:1px solid #CCCCCC;background:#CCCCCC;color:#CCCCCC;}
.battle-log .rated {padding:3px 4px;} .battle-log .rated strong {color:white;background:#89A;padding:1px 4px;border-radius:4px;}
.battle-log .message-error {color:#992222;} .battle-log .message-throttle-notice, .battle-log .message-error-notice {color:#992222;}
.battle-log .message-announce {background:#6688AA;color:white;padding:1px 4px 2px;} .battle-log .message-announce a, .broadcast-red a, .broadcast-blue a, .broadcast-green a {color:#DDEEFF;}
.battle-log .broadcast-red {background-color:#AA5544;color:white;padding:2px 4px;} .battle-log .broadcast-blue {background-color:#6688AA;color:white;padding:2px 4px;}
.infobox {border:1px solid #6688AA;padding:2px 4px;} .infobox-limited {max-height:200px;overflow:auto;overflow-x:hidden;}
.broadcast-green {background-color:#559955;color:white;padding:2px 4px;}
.message-learn-canlearn {font-weight:bold;color:#228822;text-decoration:underline;} .message-learn-cannotlearn {font-weight:bold;color:#CC2222;text-decoration:underline;}
.message-effect-weak {font-weight:bold;color:#CC2222;} .message-effect-resist {font-weight:bold;color:#6688AA;} .message-effect-immune {font-weight:bold;color:#666666;}
.message-learn-list {margin-top:0;margin-bottom:0;} .message-throttle-notice, .message-error-notice {color:#992222;}
.message-overflow, .chat small.message-overflow {font-size:0pt;} .message-overflow::before {font-size:9pt;content:'...';}
.subtle {color:#3A4A66;}
</style>
<div class="wrapper replay-wrapper">
<input type="hidden" name="replayid" value="${escapeHTML(fullid)}" />
<div class="replay-header"><strong>${escapeHTML(replay.format)}</strong><br />${players}<br />
<small class="subtle">Uploaded ${escapeHTML(uploaded)} &middot; <a href="/replays/">More replays</a> &middot; <a href="/">Play</a></small></div>
<div class="battle"></div><div class="battle-log"></div><div class="replay-controls"></div><div class="replay-controls-2"></div>
<script type="text/plain" class="battle-log-data">${log}</script>
</div>
<script src="/js/replay-embed.js?${Math.floor(Date.now() / 1000 / 60 / 60 / 24)}"></script>
`;
}

function listPage(replays) {
	const rows = replays.map(replay => {
		const date = new Date(replay.uploadtime * 1000).toISOString().slice(0, 10);
		return `<li><a href="/replays/${escapeHTML(replay.id)}"><small>${escapeHTML(replay.format)}:</small> ` +
			`<strong>${replay.players.map(escapeHTML).join('</strong> vs. <strong>')}</strong></a> ` +
			`<small class="date">${date}</small></li>`;
	}).join('\n');
	return `<!DOCTYPE html>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width" />
<title>Platinum Kaizo replays</title>
<style>
body {font-family:Verdana, sans-serif;font-size:10pt;max-width:640px;margin:20px auto;padding:0 12px;}
ul {list-style:none;padding:0;} li {padding:6px 0;border-bottom:1px solid #DDD;} a {color:#2266AA;text-decoration:none;}
.date {color:#888;float:right;}
@media (prefers-color-scheme: dark) {body {background:#222;color:#DDD;} a {color:#88BBEE;} li {border-color:#444;}}
</style>
<h1>Platinum Kaizo replays</h1>
<p>The ${RECENT_COUNT} most recent public replays. <a href="/">Back to the server</a></p>
<ul>
${rows || '<li>No replays have been uploaded yet.</li>'}
</ul>
`;
}

/** Serves /replays/, /replays/<id>, /replays/<id>.json and /replays/<id>.log */
exports.handle = function (req, res) {
	if (req.method !== 'GET' && req.method !== 'HEAD') return false;
	let urlPath;
	try {
		urlPath = new URL(req.url || '/', 'http://localhost').pathname;
	} catch {
		return false;
	}
	const match = REPLAY_PATH.exec(urlPath);
	if (!match) return false;
	const [, fullid, ext] = match;

	const send = (status, type, body) => {
		res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-cache' });
		res.end(req.method === 'HEAD' ? undefined : body);
	};
	try {
		if (!fullid) {
			const recent = loadIndex().filter(isListed).sort((a, b) => b.uploadtime - a.uploadtime);
			send(200, 'text/html', listPage(recent.slice(0, RECENT_COUNT)));
			return true;
		}

		// private replays are linked as <id>-<password>pw
		let id = fullid;
		let password = null;
		const pwMatch = /^(.+)-([a-z0-9]+)pw$/.exec(fullid);
		if (pwMatch) [, id, password] = pwMatch;
		const replay = loadReplay(id);
		if (!replay || (replay.password && replay.password !== password)) {
			send(404, 'text/plain', 'Replay not found.');
			return true;
		}

		if (ext === 'log') {
			send(200, 'text/plain', replay.log);
		} else if (ext === 'json') {
			send(200, 'application/json', JSON.stringify({
				id: replay.id, format: replay.format, formatid: toID(replay.format), players: replay.players,
				log: replay.log, rating: replay.rating, uploadtime: replay.uploadtime, private: replay.private,
			}));
		} else {
			send(200, 'text/html', replayPage(replay, fullid));
		}
	} catch (e) {
		console.error(`Kaizo replay error (${urlPath}):`, e);
		send(500, 'text/plain', 'The replay could not be loaded.');
	}
	return true;
};
