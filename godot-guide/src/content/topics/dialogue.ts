import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'dialogue',
  blurb: md`Conversations as JSON graphs played by one \`DialogueBox\`, story flags in \`GameState\` that gate branches and track quests, \`Interactable\`/\`Interactor\` for "press interact to talk", and cutscenes that are an \`AnimationPlayer\` with method-track keys.`,
  keyIdeas: [
    {
      title: 'Dialogue is data',
      md: md`A conversation is a JSON file: \`"start"\` and a \`"nodes"\` dictionary keyed by id. A node has \`speaker\`, \`text\`, optional \`portrait\`, and one of \`next\`, \`choices\` (each with \`text\`, \`next\`, optional \`if\`) or \`branch\` (a list of \`if\`/\`next\`). \`"set"\` lists flags to raise. \`"end"\` (or no \`next\`) finishes. Writers edit text without touching code.`,
    },
    {
      title: 'One box, driven by await',
      md: md`\`DialogueBox.play(path, start_id)\` walks the graph in a \`while\` loop: \`await say(...)\` until the player advances, \`await _ask(choices)\` for a pick. The typewriter raises \`Label.visible_characters\` at 40 per second with a 0.12 s pause after punctuation; \`interact\` while typing completes the line instead of skipping it.`,
    },
    {
      title: 'Story flags are ints',
      md: md`\`GameState.flags\` maps a name to an int: 0 or missing is "not yet", 1 "happened", larger values count things (\`herbs = 3\`). \`set_flag()\` emits \`Events.flag_changed\` only on a real change. \`check("herbs>=3")\`, \`check("!met_elder")\` and \`check("")\` (always true) gate choices and branches with one tiny grammar.`,
    },
    {
      title: 'Quests are flags with text',
      md: md`A \`QuestData\` resource is a title, a \`start_flag\` and an ordered list of \`QuestStep\` (\`description\`, \`flag\`, \`target\`). The current step is the first whose flag is below its target. Nothing stores quest progress separately, so saving the flags saves the quests, and \`quest_updated\` fires when a step's text changes.`,
    },
    {
      title: 'Cutscenes are animations',
      md: md`A \`Cutscene\` node plays one \`AnimationPlayer\` animation that moves NPCs and a cutscene \`Camera2D\`. A Call Method key runs \`say(path, id)\`, which pauses the animation, emits \`dialogue_requested\` and resumes on \`dialogue_finished\`. \`cutscene_started\` locks the player; a \`once_flag\` stops it replaying.`,
    },
  ],
  api: [
    { name: 'JSON.parse_string()', use: md`Parse a dialogue file; check the result \`is Dictionary\` before use.` },
    { name: 'FileAccess.get_file_as_string()', use: md`Read the whole JSON file from \`res://resources/dialogue/\`.` },
    { name: 'Label.visible_characters', use: md`Typewriter: set to 0, raise over time, \`-1\` shows everything.` },
    { name: 'Label.get_total_character_count()', use: md`When the typewriter has finished.` },
    { name: 'await signal', use: md`\`await advanced\` and \`var picked: String = await chosen\` keep the conversation linear in code.` },
    { name: 'Button.grab_focus()', use: md`Focus the first choice so a gamepad can pick it.` },
    { name: 'AnimationPlayer Call Method track', use: md`Starts lines in a cutscene; \`pause()\` and \`play()\` with no name to resume.` },
    { name: 'Camera2D.make_current()', use: md`Hand the view to the cutscene camera and back.` },
    { name: 'Area2D + Interactor', use: md`An \`Interactable\` (layer \`interactable\` 7) found by the player's \`Interactor\`, facing within \`facing_cos\` 0.5.` },
    { name: '@export_file("*.json")', use: md`Pick an NPC's conversation file in the Inspector.` },
  ],
  formulas: [
    { name: 'Typing time for a line', tex: md`t = \frac{n}{\text{cps}} + k \cdot t_{\text{pause}}`, note: md`$n$ characters, $k$ punctuation marks. 80 characters with 4 marks: $80/40 + 4 \cdot 0.12 = 2.48$ s.` },
  ],
  numbers: [
    ['Typing speed', '40 characters per second'],
    ['Punctuation pause', '0.12 s after . , ! ? ; :'],
    ['Interact facing threshold', 'dot ≥ 0.5 (60°)'],
    ['Interactable layer', '7'],
    ['Cutscene camera return', '0.5 s sine ease'],
  ],
  snippets: [
    {
      title: 'A conversation file',
      file: 'resources/dialogue/elder.json',
      lang: 'text',
      code: md`{
	"start": "greet",
	"nodes": {
		"greet": {
			"speaker": "Elder Maren",
			"text": "Kai. The north road has been quiet, and I do not like quiet.",
			"choices": [
				{ "text": "I will look into it.", "next": "accept" },
				{ "text": "I found the herbs.", "next": "herbs", "if": "herbs>=3" }
			]
		},
		"accept": { "speaker": "Elder Maren", "text": "Take the lantern.", "set": ["herbs_started"], "next": "end" },
		"herbs": { "speaker": "Elder Maren", "text": "Good. Bring them to the well.", "set": ["herbs_returned"] }
	}
}`,
    },
    {
      title: 'Walking the graph',
      file: 'ui/dialogue_box.gd',
      fragment: true,
      code: gd`
func play(path: String, start_id: String = "") -> void:
    var data := DialogueData.load_file(path)
    if data == null:
        return
    var id := start_id if start_id != "" else data.start
    Events.dialogue_started.emit()
    while id != "" and id != "end":
        var node := data.get_node_data(id)
        if node.is_empty():
            push_error("%s: no node named '%s'" % [path, id])
            break
        if node.has("branch"):
            id = _pick_branch(node)
            continue
        await say(node.get("speaker", ""), node.get("text", ""), _portrait(node))
        for flag in node.get("set", []):
            GameState.set_flag(flag)
        if node.has("choices"):
            id = await _ask(node["choices"])
        else:
            id = node.get("next", "end")
    close()
    Events.dialogue_finished.emit()
`,
    },
  ],
  pitfalls: [
    md`The first line appears fully typed: two scripts polled \`Input.is_action_just_pressed("interact")\` in the same frame. Handle it in \`_unhandled_input\` and call \`get_viewport().set_input_as_handled()\`.`,
    md`A typo in a \`next\` id silently ends the conversation: \`push_error\` on a missing node, and run a validator over every file.`,
    md`Pausing the tree for a cutscene freezes the game forever: the \`AnimationPlayer\` pauses too, so \`animation_finished\` never fires. Lock the player's input instead.`,
    md`The player walks during dialogue: lock the \`PlayerController\` on \`dialogue_started\` and \`cutscene_started\`, and zero \`intent.move\` when locking.`,
    md`Quest progress stored separately from flags drifts out of sync; derive the current step from the flags.`,
    md`\`JSON\` numbers come back as floats: a flag written as \`3\` reads as \`3.0\`; wrap reads in \`int()\`.`,
  ],
  lessons: ['r04-1', 'r04-2', 'r04-3', 'g03-2', 'r06-1'],
  figure: { type: 'rpg.dialogue', mode: 'graph' },
};
