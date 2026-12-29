param($out)
Add-Type -AssemblyName System.Speech
$lines='Twinkle, twinkle, little star.','How I wonder, what you are.','Up above the world so high.','Like a diamond in the sky.'
$all=@()
for($i=0;$i -lt 4;$i++){
 $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
 $s.SelectVoice('Microsoft Zira Desktop'); $s.Rate=-3
 $f=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
 $s.SetOutputToWaveFile("$out\line$i.wav",$f)
 $id="ph$i"
 Register-ObjectEvent $s PhonemeReached -SourceIdentifier $id | Out-Null
 $s.Speak($lines[$i]); $s.SetOutputToNull()
 Start-Sleep -Milliseconds 300
 $ph=@(Get-Event -SourceIdentifier $id | % { [pscustomobject]@{p=(($_.SourceEventArgs.Phoneme.ToCharArray()|%{'{0:x4}' -f [int]$_}) -join ' ');t=$_.SourceEventArgs.AudioPosition.TotalSeconds;d=$_.SourceEventArgs.Duration.TotalSeconds;e=[int]$_.SourceEventArgs.Emphasis} })
 $all+=,@{line=$lines[$i];ph=$ph}
 $s.Dispose()
}
[IO.File]::WriteAllText("$out\ph.json",($all|ConvertTo-Json -Depth 5))
