$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$request = [Console]::In.ReadToEnd() | ConvertFrom-Json
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
switch ($request.action) {
  'screenshot' {
    $bitmap = [System.Drawing.Bitmap]::new($bounds.Width, $bounds.Height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $stream = [System.IO.MemoryStream]::new()
    try {
      $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
      $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
      [Console]::Write([Convert]::ToBase64String($stream.ToArray()))
    } finally {
      $stream.Dispose()
      $graphics.Dispose()
      $bitmap.Dispose()
    }
  }
  'click' {
    $x = [int]$request.x
    $y = [int]$request.y
    if ($x -lt 0 -or $y -lt 0 -or $x -ge $bounds.Width -or $y -ge $bounds.Height) {
      throw 'Coordinates are outside the primary screen.'
    }
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class DesktopMouse {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
}
'@
    if (-not [DesktopMouse]::SetCursorPos($bounds.X + $x, $bounds.Y + $y)) { throw 'Could not move cursor.' }
    [DesktopMouse]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
    [DesktopMouse]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
  }
  'type' {
    $text = [string]$request.content
    if ($text.Length -gt 1000 -or $text -match '[^\x20-\x7E]') {
      throw 'Typing supports up to 1000 printable ASCII characters.'
    }
    $escaped = [regex]::Replace($text, '[+^%~(){}\[\]]', { param($m) '{' + $m.Value + '}' })
    [System.Windows.Forms.SendKeys]::SendWait($escaped)
  }
  'key' {
    $keys = @{ Enter = '{ENTER}'; Tab = '{TAB}'; Escape = '{ESC}'; Up = '{UP}'; Down = '{DOWN}'; Left = '{LEFT}'; Right = '{RIGHT}' }
    if (-not $keys.ContainsKey([string]$request.content)) { throw 'Unsupported key.' }
    [System.Windows.Forms.SendKeys]::SendWait($keys[[string]$request.content])
  }
  'scroll' {
    $x = [int]$request.x
    $y = [int]$request.y
    if ($x -lt 0 -or $y -lt 0 -or $x -ge $bounds.Width -or $y -ge $bounds.Height) {
      throw 'Coordinates are outside the primary screen.'
    }
    if ($request.content -notin @('up', 'down')) { throw 'Use up or down.' }
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class DesktopWheel {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
}
'@
    if (-not [DesktopWheel]::SetCursorPos($bounds.X + $x, $bounds.Y + $y)) { throw 'Could not move cursor.' }
    $amount = if ($request.content -eq 'up') { [uint32]360 } else { [uint32]4294966936 }
    [DesktopWheel]::mouse_event(0x0800, 0, 0, $amount, [UIntPtr]::Zero)
  }
  default { throw 'Unknown desktop action.' }
}
