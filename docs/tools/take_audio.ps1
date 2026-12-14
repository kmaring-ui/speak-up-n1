# Toma el WAV más reciente de Descargas, lo guarda en _originals\audio\<Batch>.wav y lo corta.
param([Parameter(Mandatory)][string]$Batch, [Parameter(Mandatory)][string[]]$Names, [double]$MinSil = 0.6, [switch]$Whole)
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$wav = Get-ChildItem "$env:USERPROFILE\Downloads" -Filter "Generated Audio*.wav" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $wav -or ((Get-Date) - $wav.LastWriteTime).TotalMinutes -gt 3) { "ERROR: no hay WAV reciente en Descargas"; exit 1 }
$dest = Join-Path $root "_originals\audio\$Batch.wav"
Move-Item $wav.FullName $dest -Force
& (Join-Path $PSScriptRoot "split_audio.ps1") -Wav $dest -Names $Names -MinSil $MinSil -Whole:$Whole 2>$null
