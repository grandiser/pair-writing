#!/usr/bin/env node
// pair-writing: review a PDF in the browser with an AI agent.
// You highlight text and comment; the agent waits for your batch, edits the source, rebuilds the PDF,
// and the page reloads with your comments cleared.
//
//   node pair-writing.mjs serve <file.pdf> [--port 4317] [--open]   start the review page
//   node pair-writing.mjs wait  <file.pdf> [--timeout <seconds>]     block until a batch is sent; print it as JSON
//   node pair-writing.mjs done  <file.pdf>                           clear the batch after applying it
//
// State lives next to the PDF in .pair-writing/<pdf name>/:
//   comments.json   draft comments, autosaved as the reviewer types
//   submitted.json  the batch the reviewer sent; it exists only while the agent works on it
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGE = join(dirname(fileURLToPath(import.meta.url)), 'web', 'index.html');
const USAGE = `usage:
  node pair-writing.mjs serve <file.pdf> [--port 4317] [--open]
  node pair-writing.mjs wait  <file.pdf> [--timeout <seconds>]
  node pair-writing.mjs done  <file.pdf>`;

function parseArgs(argv) {
  const [command, file, ...rest] = argv;
  const opts = { port: 4317, open: false, timeout: 0 };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--port') opts.port = Number(rest[++i]);
    else if (rest[i] === '--timeout') opts.timeout = Number(rest[++i]);
    else if (rest[i] === '--open') opts.open = true;
    else fail(`unknown option ${rest[i]}`);
  }
  if (!['serve', 'wait', 'done'].includes(command) || !file) fail(USAGE);
  return { command, pdf: resolve(file), ...opts };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function stateFiles(pdf) {
  const dir = join(dirname(pdf), '.pair-writing', basename(pdf));
  mkdirSync(dir, { recursive: true });
  return { comments: join(dir, 'comments.json'), submitted: join(dir, 'submitted.json') };
}

const mtime = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0);
const readJson = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback);

function body(req) {
  return new Promise((done) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => done(s));
  });
}

function send(res, code, data, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

function serve({ pdf, port, open }) {
  if (!existsSync(pdf)) fail(`no such file: ${pdf}`);
  const files = stateFiles(pdf);
  createServer(async (req, res) => {
    const url = req.url.split('?')[0];
    const route = `${req.method} ${url}`;
    if (route === 'GET /') return send(res, 200, readFileSync(PAGE), 'text/html');
    if (route === 'GET /doc.pdf') return send(res, 200, readFileSync(pdf), 'application/pdf');
    if (route === 'GET /state') {
      return send(res, 200, {
        name: basename(pdf), pdf: mtime(pdf), rev: mtime(files.comments),
        submitted: existsSync(files.submitted), page: mtime(PAGE),
      });
    }
    if (route === 'GET /comments') return send(res, 200, readJson(files.comments, []));
    if (route === 'PUT /comments') {
      writeFileSync(files.comments, JSON.stringify(JSON.parse(await body(req)), null, 2));
      return send(res, 200, { rev: mtime(files.comments) });
    }
    if (route === 'POST /submit') {
      const comments = readJson(files.comments, []);
      if (!comments.length) return send(res, 400, { error: 'no comments' });
      writeFileSync(files.submitted, JSON.stringify({ document: basename(pdf), sentAt: new Date().toISOString(), comments }, null, 2));
      return send(res, 200, { ok: true });
    }
    if (route === 'POST /unsubmit') {
      if (existsSync(files.submitted)) unlinkSync(files.submitted);
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: 'not found' });
  }).listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}`;
    console.log(`pair-writing: reviewing ${basename(pdf)} at ${url}`);
    if (open) {
      const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
      spawn(cmd, [url], { stdio: 'ignore', detached: true }).unref();
    }
  });
}

async function wait({ pdf, timeout }) {
  const { submitted } = stateFiles(pdf);
  const start = Date.now();
  while (!existsSync(submitted)) {
    if (timeout && Date.now() - start > timeout * 1000) fail('timed out waiting for comments');
    await new Promise((r) => setTimeout(r, 1000));
  }
  process.stdout.write(readFileSync(submitted, 'utf8') + '\n');
}

function done({ pdf }) {
  const files = stateFiles(pdf);
  writeFileSync(files.comments, '[]');
  if (existsSync(files.submitted)) unlinkSync(files.submitted);
  console.log('pair-writing: batch cleared; the page is ready for the next round');
}

const args = parseArgs(process.argv.slice(2));
({ serve, wait, done })[args.command](args);
