param([string]$ResultPath)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$form=New-Object System.Windows.Forms.Form
$form.Text='Sunny computer use isolated test'
$form.Size=New-Object System.Drawing.Size(500,350)
$form.StartPosition='CenterScreen'
$text=New-Object System.Windows.Forms.TextBox
$text.Location=New-Object System.Drawing.Point(20,20)
$text.Width=440
$button=New-Object System.Windows.Forms.Button
$button.Text='Count click'
$button.Location=New-Object System.Drawing.Point(20,70)
$button.Width=140
$script:clicks=0
$button.Add_Click({$script:clicks++})
$form.Controls.Add($text);$form.Controls.Add($button)
$form.Add_Shown({$form.Activate();$text.Focus()})
$timer=New-Object System.Windows.Forms.Timer
$timer.Interval=100
$script:shown=$false
$timer.Add_Tick({
 if (!$script:shown) { $form.Show();$form.WindowState='Normal';$form.Activate();$text.Focus();$script:shown=$true }
 $location=$button.PointToScreen((New-Object System.Drawing.Point(20,10)))
 $record=@{windowId=$form.Handle.ToInt64().ToString();text=$text.Text;clicks=$script:clicks;buttonX=($location.X-$form.Left);buttonY=($location.Y-$form.Top)}
 [System.IO.File]::WriteAllText($ResultPath,($record | ConvertTo-Json -Compress))
})
$timer.Start()
$quit=New-Object System.Windows.Forms.Timer
$quit.Interval=60000
$quit.Add_Tick({$form.Close()})
$quit.Start()
[System.Windows.Forms.Application]::Run($form)
$timer.Dispose();$quit.Dispose();$form.Dispose()
