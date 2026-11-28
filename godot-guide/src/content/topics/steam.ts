import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'steam',
  blurb: md`From "it runs in the editor" to "it is for sale": release exports for Windows and Linux that scale cleanly on a Steam Deck, a Steamworks app with depots fed by \`steamcmd\`, a \`SteamService\` autoload around GodotSteam for achievements, Auto-Cloud saves, and the revenue arithmetic.`,
  keyIdeas: [
    {
      title: 'An export is engine + .pck',
      md: md`Install **export templates** of your exact editor version (*Editor → Manage Export Templates → Download and Install*). Presets live in \`export_presets.cfg\`, which you commit; signing secrets go to \`.godot/export_credentials.cfg\`. An export is an executable plus a \`.pck\` that must stay together (or *Embed PCK*). Ship with *Export With Debug* unticked, and script it: \`godot --headless --export-release "Linux" builds/linux/Shardbound.x86_64\`.`,
    },
    {
      title: 'Steam Deck: 1280×800, small',
      md: md`At 320×180 with integer scaling, the Deck shows 4× (1280×720) with 40 px bars above and below. The screen is small, so check HUD text at arm's length. The Deck runs a native Linux build or the Windows build through Proton; test both. Design for gamepad first, and pause on \`NOTIFICATION_APPLICATION_FOCUS_OUT\` (the Steam overlay, sleep, alt-tab).`,
    },
    {
      title: 'Steamworks vocabulary',
      md: md`Paying the Steam Direct fee (US\$100 per game, paid back after US\$1,000 of adjusted gross revenue) creates an **app ID**. A **depot** is a set of files, usually one per OS. A **build** is one upload. A **branch** decides which build players get: *default* for everyone, *beta* for testers. Uploading with \`steamcmd\` and an app-build VDF creates a build; nothing reaches players until a build is set live on *default*.`,
    },
    {
      title: 'Keep Steam behind one autoload',
      md: md`Achievements and cloud saves require the Steamworks SDK. Godot does not include it; **GodotSteam** wraps it as a \`Steam\` singleton. Gameplay code emits \`Events\`; an achievements node maps events to \`SteamService.unlock_achievement()\`; only \`SteamService\` touches \`Steam\`, and it does nothing when the singleton is missing, so DRM-free and playtest builds still run. Call \`run_callbacks()\` every frame.`,
    },
    {
      title: 'Cloud saves and revenue',
      md: md`Auto-Cloud syncs files from a root folder, subdirectory and pattern configured in Steamworks, with no code. Turn on *Use Custom User Dir* so \`user://\` has a predictable path, and compare it with \`OS.get_user_data_dir()\`. Revenue: regional pricing, discounts, tax and refunds come off first; Valve takes 30% of adjusted gross, 25% above US\$10M and 20% above US\$50M per game.`,
    },
  ],
  api: [
    { name: 'Editor → Manage Export Templates', use: md`Install templates matching the editor version exactly.` },
    { name: 'godot --headless --export-release "<preset>" <path>', use: md`Scripted release export; \`--export-debug\` for test builds.` },
    { name: 'export_presets.cfg', use: md`Presets, export path and \`exclude_filter\` (\`test/*, docs/*\`); commit it.` },
    { name: 'NOTIFICATION_APPLICATION_FOCUS_OUT', use: md`In \`_notification(what)\`: pause when the window loses focus.` },
    { name: 'Engine.has_singleton("Steam") / get_singleton()', use: md`Detect and fetch GodotSteam; run without Steam if absent.` },
    { name: 'Steam.steamInitEx() (GodotSteam, illustrative)', use: md`Initialise; returns a Dictionary whose \`status\` is 0 on success.` },
    { name: 'Steam.setAchievement() + storeStats() (illustrative)', use: md`Set an achievement by API name, then send it to Steam.` },
    { name: 'Steam.run_callbacks() (illustrative)', use: md`Every frame: delivers Steam's replies and events.` },
    { name: 'steamcmd +run_app_build <vdf>', use: md`Upload depots described by an app-build VDF.` },
    { name: 'application/config/use_custom_user_dir', use: md`A stable \`user://\` folder for Auto-Cloud.` },
    { name: 'Engine.get_license_text() / get_copyright_info()', use: md`Godot's MIT notice and third-party notices for the credits.` },
  ],
  formulas: [
    { name: 'Adjusted gross revenue', tex: md`A = P\,N\,(1-r)(1-d)(1-v)(1-f)`, note: md`Price $P$, copies $N$, regional pricing $r$, discounts $d$, tax $v$, refunds $f$.` },
    { name: 'Developer share (below US$10M)', tex: md`\text{net} = 0.7\,A` },
    { name: 'Copies to recoup the fee', tex: md`N = \left\lceil \frac{1000}{P\,(1-r)(1-f)} \right\rceil`, note: md`US\$9.99, −20% regional, 5% refunds: 132 copies.` },
    { name: 'Deck integer scale', tex: md`k = \left\lfloor \min\!\left(\frac{1280}{320},\ \frac{800}{180}\right) \right\rfloor = 4` },
  ],
  numbers: [
    ['Steam Direct fee', 'US$100 per game'],
    ['Fee paid back after', 'US$1,000 adjusted gross'],
    ['Valve share', '30%; 25% above US$10M; 20% above US$50M'],
    ['Steam Deck screen', '1280×800, 4× with 40 px bars'],
    ['Test app ID', '480 (Spacewar)'],
    ['Depots', 'one per OS (Windows, Linux)'],
  ],
  snippets: [
    {
      title: 'SteamService autoload (GodotSteam calls are illustrative)',
      file: 'scripts/autoload/steam_service.gd',
      code: gd`
extends Node
## The only script that talks to Steam. Check GodotSteam names and return values
## against the version you install.

const APP_ID := 480  # Valve's test app; replace with your own

var is_ready := false
var _steam = null  # untyped: its methods come from the extension


func _init() -> void:
    OS.set_environment("SteamAppId", str(APP_ID))  # when started from the editor
    OS.set_environment("SteamGameId", str(APP_ID))


func _ready() -> void:
    if not Engine.has_singleton("Steam"):
        push_warning("GodotSteam is not installed: running without Steam")
        return
    _steam = Engine.get_singleton("Steam")
    var result: Dictionary = _steam.steamInitEx()
    if int(result.get("status", -1)) != 0:
        push_warning("Steam init failed: %s" % result.get("verbal", "unknown error"))
        return
    is_ready = true


func _process(_delta: float) -> void:
    if is_ready:
        _steam.run_callbacks()


func unlock_achievement(api_name: String) -> void:
    if not is_ready:
        return
    _steam.setAchievement(api_name)
    _steam.storeStats()  # without it the change may never reach Steam
`,
    },
    {
      title: 'Release builds from the command line',
      file: 'tools/build.sh',
      lang: 'text',
      code: md`#!/bin/sh
# Export release builds. "godot" is the editor binary of the same version as the templates.
set -e
mkdir -p builds/windows builds/linux
godot --headless --export-release "Windows Desktop" builds/windows/Shardbound.exe
godot --headless --export-release "Linux" builds/linux/Shardbound.x86_64
echo "Built $(git describe --tags --always)"`,
    },
  ],
  pitfalls: [
    md`"No export template found": templates are missing or from another version (4.4.1 templates do not fit a 4.4 editor).`,
    md`Shipping a debug build: *Export With Debug* was left ticked, so the debugger and debug-only cheats ship too.`,
    md`Copying only the executable: the \`.pck\` must sit next to it, or tick *Embed PCK*.`,
    md`An upload "succeeded" and players see nothing: the build was never set live on *default*.`,
    md`Steamworks changes have no effect: most app configuration needs **Publish** first.`,
    md`Gameplay code that calls \`Steam\` directly crashes every build without GodotSteam; route through \`SteamService\`.`,
    md`Achievements set but never recorded: \`storeStats()\` was not called after \`setAchievement()\`.`,
  ],
  lessons: ['p03-1', 'p03-2', 'p03-3', 'p04-3', 'g01-1'],
  figure: { type: 'ship.steampipe' },
};
