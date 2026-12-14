# Genera img/brand/ (iconos 192, 512, maskable 512, apple-touch 180 y logotipo) desde img/tests con ffmpeg.
$app = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$ff = Join-Path (Split-Path $app -Parent) 'ffmpeg.exe'
$src = Join-Path $app 'img\tests\icon_v1.png'
$logo = Join-Path $app 'img\tests\logo_v1.png'
$out = Join-Path $app 'img\brand'
New-Item -ItemType Directory -Force $out | Out-Null
& $ff -v error -y -i $src -vf 'scale=192:192:flags=lanczos' (Join-Path $out 'icon-192.png')
& $ff -v error -y -i $src -vf 'scale=512:512:flags=lanczos' (Join-Path $out 'icon-512.png')
& $ff -v error -y -i $src -vf 'scale=180:180:flags=lanczos' (Join-Path $out 'apple-touch-icon.png')
# maskable: el icono al 80 % sobre fondo crema, para que Android pueda recortarlo en circulo
& $ff -v error -y -i $src -vf 'scale=410:410:flags=lanczos,pad=512:512:51:51:color=0xFFF8EE' (Join-Path $out 'icon-maskable-512.png')
& $ff -v error -y -i $logo -vf 'scale=640:-1:flags=lanczos' (Join-Path $out 'logo.png')
Get-ChildItem $out | Select-Object Name, Length | Format-Table -AutoSize
