$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$request = [Console]::In.ReadToEnd() | ConvertFrom-Json
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class SunnyInput {
 public delegate bool EnumProc(IntPtr h, IntPtr p);
 [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left,Top,Right,Bottom; }
 [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
 [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public UNION data; }
 [StructLayout(LayoutKind.Explicit)] public struct UNION { [FieldOffset(0)] public MOUSE mouse; [FieldOffset(0)] public KEY key; }
 [StructLayout(LayoutKind.Sequential)] public struct MOUSE { public int dx,dy; public uint mouseData,flags,time; public UIntPtr extra; }
 [StructLayout(LayoutKind.Sequential)] public struct KEY { public ushort vk,scan; public uint flags,time; public UIntPtr extra; }
 [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p,IntPtr l);
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,StringBuilder b,int n);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out RECT r);
 [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h,IntPtr dc,uint flags);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
 [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h,uint flags);
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern uint SendInput(uint n,INPUT[] data,int size);
 public static long[] Windows() { var found=new List<long>(); EnumWindows((h,p)=>{if(IsWindowVisible(h)&&!IsIconic(h))found.Add(h.ToInt64());return true;},IntPtr.Zero); return found.ToArray(); }
 public static string Title(IntPtr h) { var b=new StringBuilder(1024);GetWindowText(h,b,b.Capacity);return b.ToString(); }
 public static uint Pid(IntPtr h) {uint p;GetWindowThreadProcessId(h,out p);return p;}
 public static RECT Rect(IntPtr h) {RECT r;if(!GetWindowRect(h,out r))throw new Exception("Window is unavailable");return r;}
 public static void Send(INPUT[] events) {if(SendInput((uint)events.Length,events,Marshal.SizeOf(typeof(INPUT)))!=events.Length)throw new Exception("Input may be incomplete; inspect before retrying. Elevated targets are unsupported.");}
 public static INPUT Key(ushort key,ushort scan,uint flags) {return new INPUT{type=1,data=new UNION{key=new KEY{vk=key,scan=scan,flags=flags}}};}
 public static void Type(string text,IntPtr h) {foreach(char c in text){if(GetForegroundWindow()!=h)throw new Exception("Focus changed; text may be partially entered");Send(new[]{Key(0,c,4),Key(0,c,6)});}}
 public static void Press(ushort key) {Send(new[]{Key(key,0,0),Key(key,0,2)});}
 public static void Mouse(uint flags,uint data) {Send(new[]{new INPUT{type=0,data=new UNION{mouse=new MOUSE{flags=flags,mouseData=data}}}});}
 public static void Click() {Send(new[]{new INPUT{type=0,data=new UNION{mouse=new MOUSE{flags=2}}},new INPUT{type=0,data=new UNION{mouse=new MOUSE{flags=4}}}});}
}
'@
[void][SunnyInput]::SetProcessDPIAware()
function Read-Window([long]$handle) {
 $h = [IntPtr]$handle
 $processId = [SunnyInput]::Pid($h)
 if (!$processId -or $processId -eq $request.ownerPid -or ![SunnyInput]::IsWindowVisible($h) -or [SunnyInput]::IsIconic($h)) { throw 'Target is unavailable or belongs to Sunny.' }
 $title = [SunnyInput]::Title($h)
 if (!$title) { throw 'Untitled windows are unsupported.' }
 $r = [SunnyInput]::Rect($h)
 $process = Get-Process -Id $processId
 if ($process.ProcessName -in @('Sunny HQ','electron')) { throw 'Sunny windows cannot be controlled.' }
 return @{windowId=[string]$handle;processId=$processId;processStart=$process.StartTime.ToUniversalTime().Ticks.ToString();title=$title;left=$r.Left;top=$r.Top;width=($r.Right-$r.Left);height=($r.Bottom-$r.Top)}
}
if ($request.action -eq 'windows') {
 $windows = @(); foreach ($handle in [SunnyInput]::Windows()) { try { $windows += Read-Window $handle } catch {} }
 @{windows=@($windows | Select-Object -First 80)} | ConvertTo-Json -Depth 5 -Compress
 exit
}
$target = Read-Window ([long]$request.windowId)
if ($request.expected) {
 foreach ($field in @('windowId','processId','processStart','title','left','top','width','height')) {
  if ([string]$target[$field] -cne [string]$request.expected.$field) { throw 'Target changed. Observe again before acting.' }
 }
}
$handle = [IntPtr][long]$request.windowId
if ($request.action -eq 'observe') {
 if ($target.width -lt 1 -or $target.height -lt 1 -or $target.width -gt 7680 -or $target.height -gt 4320) { throw 'Unsupported window size.' }
 $bitmap = New-Object System.Drawing.Bitmap($target.width,$target.height)
 $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
 $dc = $graphics.GetHdc()
 try { if (![SunnyInput]::PrintWindow($handle,$dc,2)) { throw 'Window capture failed; no screenshot available.' } }
 finally { $graphics.ReleaseHdc($dc); $graphics.Dispose() }
 $stream = New-Object System.IO.MemoryStream
 try { $bitmap.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png); $image=[Convert]::ToBase64String($stream.ToArray()) }
 finally { $stream.Dispose(); $bitmap.Dispose() }
 @{target=$target;image=$image} | ConvertTo-Json -Depth 5 -Compress
 exit
}
[void][SunnyInput]::SetForegroundWindow($handle)
Start-Sleep -Milliseconds 120
if ([SunnyInput]::GetForegroundWindow() -ne $handle) { throw 'Could not focus the approved window. Focus it manually and observe again.' }
$fresh = Read-Window ([long]$request.windowId)
foreach ($field in @('processId','processStart','title','left','top','width','height')) { if ([string]$fresh[$field] -cne [string]$target[$field]) { throw 'Target changed while focusing.' } }
switch ($request.action) {
 'click' {
  if ($request.x -lt 0 -or $request.y -lt 0 -or $request.x -ge $target.width -or $request.y -ge $target.height) { throw 'Click outside target window.' }
  $point = New-Object SunnyInput+POINT; $point.X=$target.left+$request.x; $point.Y=$target.top+$request.y
  if ([SunnyInput]::GetAncestor([SunnyInput]::WindowFromPoint($point),2) -ne $handle) { throw 'Click target is obscured by another window.' }
  if (![SunnyInput]::SetCursorPos($point.X,$point.Y)) { throw 'Cannot move cursor.' }
  if ([SunnyInput]::GetForegroundWindow() -ne $handle) { throw 'Focus changed.' }
  [SunnyInput]::Click()
 }
 'type' { [SunnyInput]::Type($request.text,$handle) }
 'key' {
  $keys = @{Enter=13;Tab=9;Escape=27;Backspace=8;Delete=46;Left=37;Up=38;Right=39;Down=40;Home=36;End=35;PageUp=33;PageDown=34}
  if (!$keys.ContainsKey($request.key)) { throw 'Unsupported key.' }
  [SunnyInput]::Press($keys[$request.key])
 }
 'scroll' {
  $point = New-Object SunnyInput+POINT; $point.X=$target.left+[int]($target.width/2); $point.Y=$target.top+[int]($target.height/2)
  if ([SunnyInput]::GetAncestor([SunnyInput]::WindowFromPoint($point),2) -ne $handle) { throw 'Scroll target is obscured.' }
  [void][SunnyInput]::SetCursorPos($point.X,$point.Y)
  if ([SunnyInput]::GetForegroundWindow() -ne $handle) { throw 'Focus changed.' }
  $delta=[int]$request.amount*120
  [SunnyInput]::Mouse(2048,[BitConverter]::ToUInt32([BitConverter]::GetBytes($delta),0))
 }
 default { throw 'Unsupported computer action.' }
}
@{dispatched=$true;action=$request.action;instruction='Observe the window again to verify the result.'} | ConvertTo-Json -Compress
