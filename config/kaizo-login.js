'use strict';

/**
 * Platinum Kaizo login server
 *
 * Showdown's accounts live on Smogon's login server (play.pokemonshowdown.com), which only
 * accepts requests from Smogon's own client pages, not from this self-hosted Kaizo client.
 * This module does the same job for this server: it answers the client's `action.php`
 * requests (register, log in, stay logged in, change password, log out) and signs a
 * login "assertion" that the server checks with `loginserverpublickey`, exactly as it
 * would check one from Smogon.
 *
 * Accounts are separate from play.pokemonshowdown.com accounts.
 *
 * Everything is stored in config/kaizo-login/ (created on first start):
 *   accounts.json      usernames and scrypt password hashes (never plain passwords)
 *   private-key.pem    signs logins: anyone with this file can log in as anyone. Keep it private.
 *   public-key.pem     checks logins
 *   session-secret     signs the "stay logged in" cookie
 * Deleting private-key.pem/public-key.pem/session-secret just logs everyone out; deleting
 * accounts.json deletes every account.
 *
 * Staff names: a name listed in config/usergroups.csv can only be registered (or used
 * unregistered) from the server computer itself, so nobody else can claim it first.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'kaizo-login');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const PRIVATE_KEY_FILE = path.join(DATA_DIR, 'private-key.pem');
const PUBLIC_KEY_FILE = path.join(DATA_DIR, 'public-key.pem');
const SECRET_FILE = path.join(DATA_DIR, 'session-secret');
const USERGROUPS_FILE = path.join(__dirname, 'usergroups.csv');

/** Paths the client sends login requests to (`/~~<server id>/action.php`). */
const ACTION_PATH = /^\/(~~[a-z0-9-]+\/)?action\.php$/;

const KEY_ALGO = 'RSA-SHA256';
/** Goes in the assertion; the server only checks it if `legalhosts` is set in config.js. */
const ASSERTION_HOST = 'kaizo';

const SESSION_COOKIE = 'kaizo_session';
const SESSION_DAYS = 30;

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 512;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const HASH_LENGTH = 64;

/** Per IP address: at most this many wrong passwords per window, and registrations per window. */
const MAX_FAILED_LOGINS = 10;
const MAX_REGISTRATIONS = 5;
const THROTTLE_WINDOW = 60 * 60 * 1000;

// ---------------------------------------------------------------------------------------------
// Keys and storage
// ---------------------------------------------------------------------------------------------

function writePrivateFile(file, contents) {
	fs.writeFileSync(file, contents, { mode: 0o600 });
}

/** Creates the signing keys and session secret on first start. Synchronous: config.js needs the key. */
function ensureKeys() {
	fs.mkdirSync(DATA_DIR, { recursive: true });
	if (!fs.existsSync(PRIVATE_KEY_FILE) || !fs.existsSync(PUBLIC_KEY_FILE)) {
		const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
			modulusLength: 2048,
			publicKeyEncoding: { type: 'spki', format: 'pem' },
			privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
		});
		writePrivateFile(PRIVATE_KEY_FILE, privateKey);
		fs.writeFileSync(PUBLIC_KEY_FILE, publicKey);
	}
	if (!fs.existsSync(SECRET_FILE)) writePrivateFile(SECRET_FILE, crypto.randomBytes(32).toString('hex'));
}

let keys = null;
function getKeys() {
	if (!keys) {
		ensureKeys();
		keys = {
			publicKey: fs.readFileSync(PUBLIC_KEY_FILE, 'utf8'),
			privateKey: fs.readFileSync(PRIVATE_KEY_FILE, 'utf8'),
			secret: fs.readFileSync(SECRET_FILE, 'utf8').trim(),
		};
	}
	return keys;
}

/** For config.js: `loginserverpublickey`. */
exports.publicKey = () => getKeys().publicKey;
exports.KEY_ALGO = KEY_ALGO;

// Read fresh on every request: the file is small, and several server processes may use it.
function loadAccounts() {
	try {
		return JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
	} catch (e) {
		if (e.code === 'ENOENT') return {};
		throw e;
	}
}

function saveAccounts(accounts) {
	const tmp = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
	writePrivateFile(tmp, JSON.stringify(accounts, null, '\t'));
	fs.renameSync(tmp, ACCOUNTS_FILE);
}

function staffIDs() {
	try {
		return fs.readFileSync(USERGROUPS_FILE, 'utf8').split('\n')
			.map(line => toID(line.split(',')[0])).filter(Boolean);
	} catch {
		return [];
	}
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

function toID(text) {
	return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/** Same clean-up the client does: no | , ; and tidy spaces. */
function cleanName(name) {
	return String(name || '').replace(/[|,;]+/g, '').replace(/\s+/g, ' ').trim();
}

function nameError(name) {
	const userid = toID(name);
	if (!/[a-z]/.test(userid)) return "Usernames must contain at least one letter.";
	if (userid.length > 18) return "Usernames must be 18 characters or shorter.";
	return null;
}

function hashPassword(password, salt) {
	return new Promise((resolve, reject) => {
		crypto.scrypt(password, Buffer.from(salt, 'hex'), HASH_LENGTH, SCRYPT_OPTIONS, (err, key) => {
			if (err) reject(err);
			else resolve(key.toString('hex'));
		});
	});
}

async function checkPassword(account, password) {
	const hash = await hashPassword(password, account.salt);
	return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(account.hash, 'hex'));
}

async function newPasswordFields(password) {
	const salt = crypto.randomBytes(16).toString('hex');
	return { salt, hash: await hashPassword(password, salt) };
}

function passwordError(password, cpassword) {
	if (password.length < MIN_PASSWORD_LENGTH) return `Your password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
	if (password.length > MAX_PASSWORD_LENGTH) return `Your password must be at most ${MAX_PASSWORD_LENGTH} characters long.`;
	if (password !== cpassword) return "Your passwords do not match.";
	return null;
}

/**
 * The challenge part of the `challstr` the client sends back: `keyid|challenge`, and the
 * browser client appends its own `|extra` part after that.
 */
function challengeOf(challstr) {
	const parts = String(challstr || '').split('|');
	const challenge = parts.length > 1 ? parts[1] : parts[0];
	return /^[0-9a-f]+$/i.test(challenge) ? challenge : '';
}

/** A signed login the server accepts with `/trn name,0,assertion`. userType '1' = unregistered, '2' = registered. */
function makeAssertion(challenge, userid, userType) {
	const data = [challenge, userid, userType, Math.floor(Date.now() / 1000), ASSERTION_HOST].join(',');
	const signature = crypto.createSign(KEY_ALGO).update(data).sign(getKeys().privateKey, 'hex');
	return `${data};${signature}`;
}

// Session cookie: userid:expiry:version:signature. `version` changes when the password does,
// which logs out every other browser.
function sign(text) {
	return crypto.createHmac('sha256', getKeys().secret).update(text).digest('hex');
}

function sessionCookie(userid, account) {
	const expiry = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
	const value = `${userid}:${expiry}:${account.sessionVersion}`;
	return `${SESSION_COOKIE}=${value}:${sign(value)}; Path=/; Max-Age=${SESSION_DAYS * 24 * 60 * 60}; HttpOnly; SameSite=Lax`;
}

const CLEAR_COOKIE = `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;

/** The logged-in account for this request, if its session cookie is valid. */
function getSession(req, accounts) {
	const cookies = String(req.headers.cookie || '').split(';');
	const cookie = cookies.map(c => c.trim()).find(c => c.startsWith(`${SESSION_COOKIE}=`));
	if (!cookie) return null;
	const parts = cookie.slice(SESSION_COOKIE.length + 1).split(':');
	if (parts.length !== 4) return null;
	const [userid, expiry, version, signature] = parts;
	const expected = sign(`${userid}:${expiry}:${version}`);
	if (signature.length !== expected.length ||
		!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
	if (Number(expiry) < Date.now()) return null;
	const account = accounts[userid];
	if (!account || String(account.sessionVersion) !== version) return null;
	return { userid, account };
}

const throttles = { login: new Map(), register: new Map() };
function isThrottled(kind, ip, limit) {
	const entry = throttles[kind].get(ip);
	if (!entry || entry.resetAt < Date.now()) return false;
	return entry.count >= limit;
}
function countAttempt(kind, ip) {
	let entry = throttles[kind].get(ip);
	if (!entry || entry.resetAt < Date.now()) {
		entry = { count: 0, resetAt: Date.now() + THROTTLE_WINDOW };
		throttles[kind].set(ip, entry);
	}
	entry.count++;
}

function isLoopback(ip) {
	return /^(127\.|::ffff:127\.)/.test(ip) || ip === '::1';
}

/**
 * Who is asking. A reverse proxy on this computer (Caddy, Cloudflare Tunnel, ...) connects
 * from 127.0.0.1 and puts the visitor's address in X-Forwarded-For, so trust that header only
 * from loopback, and only count a request as "from the server computer" when nothing was
 * forwarded.
 */
function requester(req) {
	const peer = req.socket.remoteAddress || '';
	const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map(ip => ip.trim()).filter(Boolean);
	if (!isLoopback(peer) || !forwarded.length) return { ip: peer, local: isLoopback(peer) };
	const visitor = forwarded.reverse().find(ip => !isLoopback(ip)) || forwarded[forwarded.length - 1];
	return { ip: visitor, local: false };
}

// ---------------------------------------------------------------------------------------------
// Actions (same names and replies as Smogon's login server)
// ---------------------------------------------------------------------------------------------

const json = data => ']' + JSON.stringify(data);

const actions = {
	/** On connect: log back in from the session cookie. */
	upkeep(params, ctx) {
		const session = getSession(ctx.req, loadAccounts());
		if (!session) return json({ loggedin: false });
		return json({
			loggedin: true,
			username: session.account.username,
			assertion: makeAssertion(challengeOf(params.challstr), session.userid, '2'),
		});
	},

	/** Choosing a name: unregistered names get an assertion, registered ones need a password (`;`). */
	getassertion(params, ctx) {
		const userid = toID(params.userid);
		const error = nameError(userid);
		if (error) return `;;${error}`;
		const accounts = loadAccounts();
		if (accounts[userid]) {
			const session = getSession(ctx.req, accounts);
			if (session?.userid !== userid) return ';';
			return makeAssertion(challengeOf(params.challstr), userid, '2');
		}
		if (staffIDs().includes(userid) && !ctx.local) {
			return `;;That name belongs to a staff member.`;
		}
		return makeAssertion(challengeOf(params.challstr), userid, '1');
	},

	async login(params, ctx) {
		const name = cleanName(params.name);
		const userid = toID(name);
		const password = String(params.pass || '');
		if (isThrottled('login', ctx.ip, MAX_FAILED_LOGINS)) {
			return json({ actionsuccess: false, error: "Too many wrong passwords. Try again in an hour." });
		}
		const account = loadAccounts()[userid];
		if (!account) return json({ actionsuccess: false, error: `The name "${name}" isn't registered.` });
		if (password.length > MAX_PASSWORD_LENGTH || !(await checkPassword(account, password))) {
			countAttempt('login', ctx.ip);
			return json({ actionsuccess: false, error: "Wrong password." });
		}
		ctx.setCookie = sessionCookie(userid, account);
		return json({
			actionsuccess: true,
			assertion: makeAssertion(challengeOf(params.challstr), userid, '2'),
			curuser: { loggedin: true, username: account.username, userid },
		});
	},

	async register(params, ctx) {
		const name = cleanName(params.username);
		const userid = toID(name);
		const password = String(params.password || '');
		const fail = actionerror => json({ actionsuccess: false, actionerror });

		const error = nameError(name);
		if (error) return fail(error);
		if (toID(params.captcha) !== 'pikachu') return fail("Answer the anti-spam question: what is this Pokémon?");
		const pwError = passwordError(password, String(params.cpassword || ''));
		if (pwError) return fail(pwError);
		if (staffIDs().includes(userid) && !ctx.local) {
			return fail("That name belongs to a staff member and can only be registered from the server computer.");
		}
		if (loadAccounts()[userid]) return fail(`The name "${name}" is already registered.`);
		if (isThrottled('register', ctx.ip, MAX_REGISTRATIONS)) {
			return fail("Too many accounts registered from your connection. Try again in an hour.");
		}

		const fields = await newPasswordFields(password);
		// Reload after the slow hash, in case someone registered the name meanwhile.
		const accounts = loadAccounts();
		if (accounts[userid]) return fail(`The name "${name}" is already registered.`);
		const account = { username: name, ...fields, sessionVersion: 1, registered: new Date().toISOString() };
		accounts[userid] = account;
		saveAccounts(accounts);
		countAttempt('register', ctx.ip);

		ctx.setCookie = sessionCookie(userid, account);
		return json({
			actionsuccess: true,
			assertion: makeAssertion(challengeOf(params.challstr), userid, '2'),
			curuser: { loggedin: true, username: name, userid },
		});
	},

	async changepassword(params, ctx) {
		const fail = actionerror => json({ actionsuccess: false, actionerror });
		const session = getSession(ctx.req, loadAccounts());
		if (!session) return fail("You must be logged in to change your password.");
		const oldPassword = String(params.oldpassword || '');
		const password = String(params.password || '');
		if (isThrottled('login', ctx.ip, MAX_FAILED_LOGINS)) return fail("Too many wrong passwords. Try again in an hour.");
		if (oldPassword.length > MAX_PASSWORD_LENGTH || !(await checkPassword(session.account, oldPassword))) {
			countAttempt('login', ctx.ip);
			return fail("Your old password was incorrect.");
		}
		const pwError = passwordError(password, String(params.cpassword || ''));
		if (pwError) return fail(pwError);

		const fields = await newPasswordFields(password);
		const accounts = loadAccounts();
		const account = accounts[session.userid];
		if (!account) return fail("Your account no longer exists.");
		Object.assign(account, fields, { sessionVersion: (account.sessionVersion || 0) + 1 });
		saveAccounts(accounts);
		ctx.setCookie = sessionCookie(session.userid, account);
		return json({ actionsuccess: true });
	},

	logout(params, ctx) {
		ctx.setCookie = CLEAR_COOKIE;
		return json({ actionsuccess: true });
	},

	/** Keeps the stored capitalisation/spacing in step with the name the user picked. */
	changeusername(params, ctx) {
		const accounts = loadAccounts();
		const session = getSession(ctx.req, accounts);
		const name = cleanName(params.username);
		if (session && toID(name) === session.userid && accounts[session.userid].username !== name) {
			accounts[session.userid].username = name;
			saveAccounts(accounts);
		}
		return json({ actionsuccess: true });
	},

	/** Teams saved on the login server: not supported, so there are none to load. */
	getteams() {
		return json({ teams: [] });
	},
};

/**
 * Handles a request if it is for action.php. Call from `customhttpresponse` with `req.body`
 * set to the POST body. Returns true if the request was handled.
 */
exports.handle = function (req, res) {
	let url;
	try {
		url = new URL(req.url || '/', 'http://localhost');
	} catch {
		return false;
	}
	if (!ACTION_PATH.test(url.pathname)) return false;

	const send = (status, body, cookie) => {
		const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' };
		if (cookie) headers['Set-Cookie'] = cookie;
		res.writeHead(status, headers);
		res.end(body);
	};

	// Only this server's own pages may log in (stops other websites acting for a logged-in user).
	const origin = req.headers.origin;
	if (origin) {
		let originHost = '';
		try {
			originHost = new URL(origin).host;
		} catch {}
		if (originHost !== req.headers.host) {
			send(403, 'Cross-site login requests are not allowed.');
			return true;
		}
	}

	const params = Object.fromEntries(url.searchParams);
	if (req.method === 'POST') Object.assign(params, Object.fromEntries(new URLSearchParams(req.body || '')));
	const action = Object.prototype.hasOwnProperty.call(actions, params.act) ? actions[params.act] : null;
	// Anything else Smogon's login server does (ladder lookups, replays) isn't available here.
	if (!action) {
		send(404, 'Not supported on this server.');
		return true;
	}
	// Changes must be POSTed so links and images can't trigger them.
	if (req.method !== 'POST' && !['upkeep', 'getteams'].includes(params.act)) {
		send(405, 'Use POST.');
		return true;
	}

	const ctx = { req, ...requester(req), setCookie: null };
	Promise.resolve().then(() => action(params, ctx)).then(body => {
		send(200, body, ctx.setCookie);
	}, err => {
		console.error(`Kaizo login error (${params.act}):`, err);
		send(500, json({ actionsuccess: false, actionerror: "The login server had an error. Please try again." }));
	});
	return true;
};
