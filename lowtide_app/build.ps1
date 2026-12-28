# Bundles the game from ..\lowtide into a debug-signed APK. Usage: build.ps1 [-Install]
param([switch]$Install)
$ErrorActionPreference = 'Stop'
function Get-Newest($dir) { (Get-ChildItem $dir -Directory | Sort-Object { [regex]::Replace($_.Name, '\d+', { $args[0].Value.PadLeft(12, '0') }) } | Select-Object -Last 1).FullName }
function Invoke-Step($label, [scriptblock]$block) { & $block; if ($LASTEXITCODE) { throw "$label failed ($LASTEXITCODE)" } }
$here = $PSScriptRoot; $game = (Resolve-Path "$here\..\lowtide").Path
$tools = "$HOME\android-tools"; $sdk = "$tools\sdk"; $bt = Get-Newest "$sdk\build-tools"; $jar = "$(Get-Newest "$sdk\platforms")\android.jar"; $env:JAVA_HOME = Get-Newest "$tools\jdk"; $j = "$env:JAVA_HOME\bin"

# This folder belongs to the script and is emptied on every build.
$w = "$HOME\lt-build"; if (Test-Path $w) { Remove-Item -Recurse -Force $w }
$www = "$w\assets"; New-Item -ItemType Directory $www, "$w\cls", "$w\dex" | Out-Null
foreach ($f in 'rules.js', 'deals.js', 'look.js', 'sound.js', 'game.js') { Copy-Item "$game\$f" $www }
Copy-Item "$here\app.js" $www

# The page, with its fonts from the app instead of the web.
$faces = ''; foreach ($f in @(Get-ChildItem "$here\fonts\*.woff2" -ErrorAction SilentlyContinue)) {
  $name, $weight = $f.BaseName -split '-'; Copy-Item $f.FullName $www
  $faces += "@font-face{font-family:'$($name -replace '_', ' ')';font-weight:$weight;font-display:block;src:url($($f.Name)) format('woff2')}"
}
if (-not $faces) { Write-Warning 'no fonts bundled: the app will use the phone''s own' }
$t = [IO.File]::ReadAllText("$game\index.html")
$t = [regex]::Replace($t, '<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>', { "<style>$faces</style>" })
$t = $t.Replace('<script src="rules.js">', '<script src="app.js"></script><script src="rules.js">')
if ($t -match '(src|href)="?https?:|url\(["'']?https?:') { throw 'the page still loads something from the web' }
[IO.File]::WriteAllText("$www\index.html", $t, (New-Object Text.UTF8Encoding($false)))

$java = (Get-ChildItem "$here\java" -Recurse -Filter *.java).FullName
Invoke-Step 'javac' { & "$j\javac.exe" -nowarn -encoding UTF-8 -source 17 -target 17 -classpath $jar -d "$w\cls" $java }
Push-Location "$w\cls"; try { Invoke-Step 'jar' { & "$j\jar.exe" cf "$w\c.jar" . } } finally { Pop-Location }
Invoke-Step 'd8' { & "$j\java.exe" -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 33 --lib $jar --output "$w\dex" "$w\c.jar" }
Invoke-Step 'resources' { & "$bt\aapt2.exe" compile --dir "$here\res" -o "$w\res.zip" }
Invoke-Step 'aapt2' { & "$bt\aapt2.exe" link -o "$w\a.apk" --manifest "$here\AndroidManifest.xml" -I $jar -A "$w\assets" "$w\res.zip" }
Copy-Item "$w\dex\classes.dex" $w; Push-Location $w; try { Invoke-Step 'pack' { & "$j\jar.exe" uf0M a.apk classes.dex } } finally { Pop-Location }
# A folder inside assets would be packed with a backslash on Windows, and Android could not open it.
if (& "$j\jar.exe" tf "$w\a.apk" | Where-Object { $_ -match '\\' }) { throw 'a packed path has a backslash' }
Invoke-Step 'align' { & "$bt\zipalign.exe" -f -P 16 4 "$w\a.apk" "$w\b.apk" }
Invoke-Step 'sign' { & "$j\java.exe" -jar "$bt\lib\apksigner.jar" sign --ks "$HOME\.android\debug.keystore" --ks-pass pass:android --out "$w\lowtide.apk" "$w\b.apk" }
if ($Install) { Invoke-Step 'install' { & "$sdk\platform-tools\adb.exe" install -r "$w\lowtide.apk" } }
"built $w\lowtide.apk, $((Get-Item "$w\lowtide.apk").Length) bytes"
