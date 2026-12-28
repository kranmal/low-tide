// Runs a script inside the app on the phone. Works only when the app was started with "--es store test".
// node lowtide_test/phone.js <file.js>   prints what the script's last expression gives.
const { execFileSync } = require('child_process'), fs = require('fs'), adb = require('os').homedir() + '\\android-tools\\sdk\\platform-tools\\adb.exe', run = (...a) => execFileSync(adb, a, { encoding: 'utf8' }).trim();
(async () => {
  const pid = run('shell', 'pidof', 'app.lowtide'); run('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
  try {
    const page = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.type === 'page' && p.url.includes('lowtide')), ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('no connection')); });
    const r = await new Promise(done => { ws.onmessage = m => done(JSON.parse(m.data)); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: fs.readFileSync(process.argv[2], 'utf8'), awaitPromise: true, returnByValue: true, userGesture: true, replMode: true } })); });
    const e = r.result.exceptionDetails; console.log(e ? 'ERROR ' + (e.exception?.description || e.text) : r.result.result.value); ws.close(); if (e) process.exitCode = 1;
  } finally { run('forward', '--remove', 'tcp:9333'); }
})().catch(e => { console.log('ERROR', e.message); process.exitCode = 1; });
