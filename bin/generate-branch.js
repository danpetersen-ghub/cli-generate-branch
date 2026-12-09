#!/usr/bin/env node

import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { spawnSync } from 'node:child_process';
import { platform, stdin, stdout } from 'node:process';

const environments = ['dev', 'test', 'prod'];

function selectEnvironment() {
  return new Promise((resolve, reject) => {
    let selected = 0;
    const draw = () => {
      stdout.write('\x1b[4F\x1b[J');
      stdout.write('Choose an environment (↑/↓, Enter to select):\n');
      environments.forEach((environment, index) => {
        stdout.write(`${index === selected ? '❯' : ' '} ${environment}\n`);
      });
    };

    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdout.write('\n\n\n\n');
    draw();

    const finish = (error, environment) => {
      stdin.off('keypress', onKeypress);
      stdin.setRawMode(false);
      stdout.write('\x1b[?25h\n');
      if (error) reject(error);
      else resolve(environment);
    };

    const onKeypress = (_input, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        finish(new Error('Cancelled.'));
      } else if (key.name === 'up') {
        selected = (selected + environments.length - 1) % environments.length;
        draw();
      } else if (key.name === 'down') {
        selected = (selected + 1) % environments.length;
        draw();
      } else if (key.name === 'return' || key.name === 'enter') {
        finish(null, environments[selected]);
      }
    };

    stdin.on('keypress', onKeypress);
  });
}

function formatSegment(value) {
  return value
    .trim()
    .replace(/[\s/]+/g, '_')
    .replace(/[~^:?*[\\\x00-\x1f\x7f]/g, '')
    .replace(/\.\.+/g, '.')
    .replace(/\.$/g, '')
    .replace(/^\.+/g, '')
    .replace(/\/$/g, '');
}

async function askUntilValid(rl, prompt, validate) {
  while (true) {
    const answer = (await rl.question(prompt)).trim();
    const error = validate(answer);
    if (!error) return answer;
    console.error(error);
  }
}

async function main() {
  if (!stdin.isTTY || !stdout.isTTY) {
    console.error('Run this command in an interactive terminal.');
    process.exitCode = 1;
    return;
  }

  const rl = createInterface({ input: stdin, output: stdout });
  try {
    console.log('Generate a Git branch name\n');

    const environment = await selectEnvironment();
    console.log(`Environment: ${environment}`);

    const ticket = (await rl.question('Ticket ID [12345]: ')).trim() || '12345';
    const title = await askUntilValid(
      rl,
      'Title: ',
      (value) => formatSegment(value) ? null : 'Enter a title with at least one valid character.',
    );

    const branch = `${environment.toLowerCase()}/${formatSegment(ticket)}_${formatSegment(title)}`;
    console.log(`\nBranch name: ${branch}`);
    const clipboardCommand = platform === 'darwin' ? 'pbcopy'
      : platform === 'win32' ? 'clip'
      : process.env.WAYLAND_DISPLAY ? 'wl-copy'
      : 'xclip';
    const clipboardArgs = clipboardCommand === 'xclip' ? ['-selection', 'clipboard'] : [];
    const copied = spawnSync(clipboardCommand, clipboardArgs, { input: branch, encoding: 'utf8' });
    if (copied.error || copied.status !== 0) {
      console.log('\nCould not copy to the clipboard.');
    } else {
      console.log('\nCopied branch name to clipboard.');
    }
    console.log(`\nRun your command with:\n  dgs ${branch}`);
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
