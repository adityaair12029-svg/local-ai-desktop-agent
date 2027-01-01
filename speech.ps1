param(
  [ValidateSet('listen', 'speak', 'list')]
  [string]$Mode = 'listen',
  [string]$Culture = ''
)
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
if ($Mode -eq 'list') {
  $items = @([System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() |
    ForEach-Object { @{ name = $_.Name; culture = $_.Culture.Name } })
  [Console]::Write((ConvertTo-Json -InputObject $items -Compress))
  exit 0
}
if ($Mode -eq 'listen') {
  $engine = $null
  try {
    if ($Culture) {
      $engine = [System.Speech.Recognition.SpeechRecognitionEngine]::new(
        [System.Globalization.CultureInfo]::new($Culture))
    } else {
      $engine = [System.Speech.Recognition.SpeechRecognitionEngine]::new()
    }
    $engine.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
    $engine.SetInputToDefaultAudioDevice()
    $engine.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(1000)
    $result = $engine.Recognize([TimeSpan]::FromSeconds(12))
    $words = if ($null -ne $result) { $result.Text } else { '' }
    [Console]::Write((ConvertTo-Json -InputObject @{ text = $words } -Compress))
  } finally {
    if ($null -ne $engine) { $engine.Dispose() }
  }
} else {
  $speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
  try { $speaker.Speak([Console]::In.ReadToEnd()) }
  finally { $speaker.Dispose() }
}
