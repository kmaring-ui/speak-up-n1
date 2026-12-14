# Toma la imagen de Gemini más reciente de Descargas, guarda el original y publica el WebP.
# Uso: .\take_image.ps1 -Name N1_U1_L1_word_01 -Kind card|scene|sheet
param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][ValidateSet("card","scene","sheet")][string]$Kind)
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$ffmpeg = Join-Path (Split-Path -Parent $root) "ffmpeg.exe"
$img = Get-ChildItem "$env:USERPROFILE\Downloads" -Filter "Gemini_Generated_Image*" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $img -or ((Get-Date) - $img.LastWriteTime).TotalMinutes -gt 5) { "ERROR: no hay imagen reciente en Descargas"; exit 1 }
switch ($Kind) {
  "card"  { $sub = "img";            $vf = "scale=400:400:flags=lanczos" }
  "scene" { $sub = "img";            $vf = "scale=800:600:flags=lanczos" }
  "sheet" { $sub = "img\characters"; $vf = "scale=800:-1:flags=lanczos" }
}
$origDir = Join-Path $root "_originals\$sub"; New-Item -ItemType Directory -Force $origDir | Out-Null
$orig = Join-Path $origDir ($Name + ".jpg")
Move-Item $img.FullName $orig -Force
$out = Join-Path $root "$sub\$Name.webp"
& $ffmpeg -hide_banner -loglevel error -y -i $orig -vf $vf -quality 78 $out 2>$null
"{0}`t{1} KB`t{2}" -f $Name, [math]::Round((Get-Item $out).Length/1KB,1), $orig
