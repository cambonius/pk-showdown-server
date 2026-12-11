#!/usr/bin/env node
'use strict';

process.chdir(__dirname);
require('child_process').execSync('node build', { stdio: 'inherit', cwd: __dirname });
require('module')._load('./dist/server/index.js', module, true);
