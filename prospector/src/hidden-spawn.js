// Start helper processes without opening a console window on Windows.
import { spawn } from 'node:child_process';

// For the Agent SDK: options = { command, args, cwd, env, signal }
export const spawnClaudeHidden = (o) => spawn(o.command, o.args, { cwd: o.cwd, env: o.env, signal: o.signal, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
