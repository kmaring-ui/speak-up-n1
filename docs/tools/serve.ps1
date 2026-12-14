# Servidor local para probar la app en http://localhost:8080 (Ctrl+C para parar).
# Uso: & .\docs\tools\serve.ps1   (desde la carpeta speak-up-n1)
param([int]$Port = 8080)
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8';
  '.webp'='image/webp'; '.png'='image/png'; '.jpg'='image/jpeg'; '.svg'='image/svg+xml'; '.mp3'='audio/mpeg'; '.md'='text/plain; charset=utf-8' }
if (-not (Test-Path (Join-Path $root 'img\brand\logo.png'))) { & (Join-Path $PSScriptRoot 'make_icons.ps1') }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Speak Up! en http://localhost:$Port/  (carpeta $root)"
Start-Process "http://localhost:$Port/"
while ($l.IsListening) {
  $c = $l.GetContext(); $req = $c.Request; $res = $c.Response
  try {
    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '') { $rel = 'index.html' }
    $file = Join-Path $root ($rel -replace '/', '\')
    if ($rel -match '^_originals' -or -not (Test-Path $file -PathType Leaf)) { $res.StatusCode = 404; $b = [Text.Encoding]::UTF8.GetBytes('404') }
    else {
      $b = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      if ($types.ContainsKey($ext)) { $res.ContentType = $types[$ext] }
      $res.Headers.Add('Cache-Control', 'no-cache')
    }
    $res.ContentLength64 = $b.Length
    $res.OutputStream.Write($b, 0, $b.Length)
    Write-Host "$($res.StatusCode) /$rel"
  } catch { Write-Host "error: $_" }
  finally { $res.Close() }
}
