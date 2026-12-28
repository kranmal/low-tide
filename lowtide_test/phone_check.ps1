# Speed and picture checks on the unlocked phone, about a minute. Keeps the game in front so the phone cannot lock half way.
$ErrorActionPreference = 'Stop'; $adb = "$HOME\android-tools\sdk\platform-tools\adb.exe"; $out = "$PSScriptRoot\phone"; New-Item -ItemType Directory -Force $out | Out-Null
function Test-Ready { (& $adb shell "dumpsys window | grep isKeyguardShowing=" | Out-String) -notmatch '=true' -and (& $adb shell "dumpsys power | grep mWakefulness=" | Out-String) -match 'Awake' }
function Ask($t) { [IO.File]::WriteAllText("$out\q.js", $t); node "$PSScriptRoot\phone.js" "$out\q.js" }
function Shot($n) { & $adb shell "screencap -p /data/local/tmp/lt.png"; & $adb pull -q /data/local/tmp/lt.png "$out\$n.png" | Out-Null; & $adb shell "rm /data/local/tmp/lt.png" }
function Load { (& $adb shell "top -b -n 2 -d 3 -o PID,%CPU,ARGS | grep app.lowtide | grep -v grep | tail -2") -replace '\s+', ' ' -join ' | ' }
if (-not (Test-Ready)) { 'phone is locked'; exit 1 }
& $adb shell "am force-stop app.lowtide; am start -W -n app.lowtide/.MainActivity --es store test" | Out-Null; Start-Sleep 3
$count = "const n=await new Promise(r=>{let c=0;const o=LTG.view.frame;LTG.view.frame=function(s){c++;return o.call(this,s)};setTimeout(()=>{delete LTG.view.frame;r(c/3)},3000)});"
$cost = "await (async()=>{const w=ms=>new Promise(q=>setTimeout(q,ms)),gl=LTG.view.gl,px=new Uint8Array(4),a=[];for(let i=0;i<9;i++){await w(60);const s=performance.now();for(let k=0;k<10;k++)LTG.step(.0001);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push((performance.now()-s)/10);}return a.sort((x,y)=>x-y)[4].toFixed(1);})()"
Ask "document.querySelector('dialog[open]')?.close(); document.querySelector('[data-t=normal]').click(); 1" | Out-Null; Start-Sleep 3
"resting: $(Ask "$count n.toFixed(0)") pictures a second, draw $(Ask $cost) ms, processor $(Load)"
Ask "globalThis.iv=setInterval(()=>{const p=LT.plays(LTG.s);if(LT.won(LTG.s)||LT.lost(LTG.s)){document.querySelector('#endb .main')?.click();}else if(p.length&&Math.random()<.7)LTG.cols[p[0]].click();else document.getElementById('pile').click();},260);1" | Out-Null
"busy: $(Ask "$count n.toFixed(0)") pictures a second, processor $(Load)"; Shot 'busy'
Ask "clearInterval(iv); document.querySelector('[data-t=storm]').click(); if(LT.lost(LTG.s))document.querySelector('#endb .main')?.click(); for(let i=0;i<15;i++)document.getElementById('pile').click(); 1" | Out-Null; Start-Sleep 4
"flooded: $(Ask "$count n.toFixed(0)") pictures a second, draw $(Ask $cost) ms, size $(Ask 'LTG.view.q||1'), error $(Ask 'LTG.view.gl.getError()')"; Shot 'flooded'
if (Test-Ready) { 'phone stayed unlocked throughout' } else { 'PHONE LOCKED DURING THE CHECK: figures do not count'; exit 1 }
& $adb shell "dumpsys battery | grep temperature; dumpsys thermalservice | grep -m1 'Thermal Status'" 2>$null
