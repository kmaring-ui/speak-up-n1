# Corta un WAV de AI Studio por silencios y exporta MP3 mono 48 kbps.
# Uso: .\split_audio.ps1 -Wav <ruta> -Names N1_U1_L1_lp_01,N1_U1_L1_lp_02,... [-MinSil 0.6] [-Noise -40dB] [-Whole]
param(
  [Parameter(Mandatory)] [string]$Wav,
  [Parameter(Mandatory)] [string[]]$Names,
  [double]$MinSil = 0.6,
  [string]$Noise = "-40dB",
  [switch]$Whole,
  [string]$Segments
)
$ErrorActionPreference = "Continue"
$root   = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$ffmpeg = Join-Path (Split-Path -Parent $root) "ffmpeg.exe"
$ffprobe= Join-Path (Split-Path -Parent $root) "ffprobe.exe"
$origDir= Join-Path $root "_originals\audio"
$outDir = Join-Path $root "audio"

$total = [double](& $ffprobe -v error -show_entries format=duration -of csv=p=0 $Wav)

if ($Segments) {
  # Cortes manuales "ini-fin,ini-fin" (segundos, punto decimal)
  $segs = @($Segments -split "," | ForEach-Object { $p = $_ -split "-"; @{s=[double]$p[0]; e=[double]$p[1]} })
} elseif ($Whole) {
  $segs = @(@{s=0; e=$total})
} else {
  $log = & $ffmpeg -hide_banner -nostats -i $Wav -af "silencedetect=noise=${Noise}:d=$MinSil" -f null - 2>&1 | Out-String
  $starts = [regex]::Matches($log, "silence_start: ([\d\.]+)") | ForEach-Object { [double]$_.Groups[1].Value }
  $ends   = [regex]::Matches($log, "silence_end: ([\d\.]+)")   | ForEach-Object { [double]$_.Groups[1].Value }
  # Segmentos de voz = huecos entre silencios
  $segs = @(); $cursor = 0.0
  for ($i = 0; $i -lt $starts.Count; $i++) {
    if ($starts[$i] - $cursor -gt 0.15) { $segs += @{s=$cursor; e=$starts[$i]} }
    $cursor = if ($i -lt $ends.Count) { $ends[$i] } else { $total }
  }
  if ($total - $cursor -gt 0.15) { $segs += @{s=$cursor; e=$total} }
}

if ($segs.Count -ne $Names.Count) {
  Write-Output "ERROR: $($segs.Count) segmentos, se esperaban $($Names.Count)."
  $segs | ForEach-Object { "{0:N2}-{1:N2}" -f $_.s, $_.e }
  exit 1
}

for ($i = 0; $i -lt $segs.Count; $i++) {
  $s = [math]::Max([double]0, $segs[$i].s - 0.12); $e = [math]::Min([double]$total, $segs[$i].e + 0.20)
  $inv = [Globalization.CultureInfo]::InvariantCulture
  $ss = $s.ToString("0.000", $inv); $to = $e.ToString("0.000", $inv)
  $out = Join-Path $outDir ($Names[$i] + ".mp3")
  & $ffmpeg -hide_banner -loglevel error -y -i $Wav -ss $ss -to $to -ac 1 -ar 24000 -c:a libmp3lame -b:a 48k $out
  $d = [double](& $ffprobe -v error -show_entries format=duration -of csv=p=0 $out)
  "{0}`t{1:N2}s`t{2} bytes" -f $Names[$i], $d, (Get-Item $out).Length
}

