#!/usr/bin/env node
'use strict';
// Shortcut for `node pokemon-showdown start`: builds the TypeScript sources,
// then starts the battle server. Usage: node server.js [PORT]
// (Port defaults to the setting in config/config.js, which is 8000.)

process.chdir(__dirname);
require('child_process').execSync('node build', {stdio: 'inherit', cwd: __dirname});
require('module')._load('./dist/server/index.js', module, true);
