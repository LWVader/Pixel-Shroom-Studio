import { $ } from "./app.js";

/* Emoji insertion uses the selected text field and preserves its caret. */
export function initEmojiPicker() {
  const groups = {
    Faces:
      "😀 happy|😃 smile|😄 laugh|😁 grin|😆 laughing|😅 sweat smile|😂 tears joy|🤣 rolling laugh|😊 blush|🙂 smile|😉 wink|😍 love eyes|🥰 hearts face|😘 kiss|😎 cool|🤩 star eyes|🥳 party|🤗 hug|🤔 thinking|😴 sleep|😱 surprise|🤖 robot|👻 ghost|💀 skull|🎃 pumpkin",
    Nature:
      "🍄 mushroom|🌱 seedling|🌿 herb|🍃 leaf|🍂 autumn|🍁 maple|🌲 evergreen|🌳 tree|🌴 palm|🌵 cactus|🌻 sunflower|🌹 rose|🌸 blossom|🌺 hibiscus|🪷 lotus|🌼 daisy|🌷 tulip|🦋 butterfly|🐝 bee|🐞 ladybug|🐌 snail|🐢 turtle|🐈 cat|🐕 dog|🦉 owl|🐉 dragon|🦄 unicorn|🌙 moon|⭐ star|🌟 glowing star|✨ sparkles|☀️ sun|🌈 rainbow|❄️ snowflake|🔥 fire|💧 water",
    "Art & shop":
      "🎨 art palette|🖌️ paintbrush|🖼️ picture frame|📸 camera|📷 photography|🎬 movie|🎥 video|🎞️ film|🎵 music|🎶 notes|🎧 headphones|💻 computer|🖥️ monitor|📱 phone|🛍️ shopping bags|🛒 cart|🎁 gift|📦 package|💎 crystal diamond|🏷️ label|🧵 thread|👕 shirt|📚 books|📝 writing|✍️ write|💡 idea|🔍 search|🔗 link|🌐 globe",
    "Hearts & actions":
      "❤️ red heart|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart|🤍 white heart|🤎 brown heart|🩷 pink heart|🩵 light blue heart|💖 sparkling heart|💕 two hearts|💗 growing heart|💫 dizzy star|💥 impact|🎉 celebration|🎊 confetti|🏆 trophy|🥇 medal|👍 thumbs up|👏 applause|🙌 raised hands|🤝 handshake|🙏 thanks|💪 strength|👋 wave|👉 point right|👇 point down|🚀 rocket|✅ check|✔️ check mark|☑️ checked box|❌ cross|⚠️ warning|📣 announcement|📢 loudspeaker|⏰ clock|📅 calendar|➡️ arrow right|⬇️ arrow down|↗️ arrow up|💯 hundred|🆕 new|🆓 free|🔔 bell|🔒 lock|📍 pin|🎯 target",
  };
  const emojis = Object.entries(groups).flatMap(([group, list]) =>
    list.split("|").map((item) => {
      const space = item.indexOf(" ");
      return { emoji: item.slice(0, space), name: item.slice(space + 1), group };
    }),
  );
  const targetIds = ["headline", "cta", "website", "publishCaption", "publishTitle"];
  for (const id of targetIds)
    $(id).addEventListener("focus", () => {
      $("emojiTarget").value = id;
    });
  function insert(emoji, name) {
    const target = $($("emojiTarget").value),
      start = target.selectionStart ?? target.value.length,
      end = target.selectionEnd ?? start;
    const max = target.maxLength > 0 ? target.maxLength : Infinity;
    if (target.value.length - (end - start) + emoji.length > max) {
      $("emojiStatus").textContent = "This field has reached its text limit.";
      return;
    }
    target.setRangeText(emoji, start, end, "end");
    target.dispatchEvent(new Event("input", { bubbles: true }));
    if (["publishCaption", "publishTitle"].includes(target.id)) $("socialCopySettings").open = true;
    target.focus();
    $("emojiStatus").textContent = "Inserted " + name + ".";
  }
  function render() {
    const query = $("emojiSearch").value.toLowerCase(),
      grid = $("emojiGrid");
    grid.replaceChildren();
    for (const item of emojis.filter((e) =>
      (e.name + " " + e.group + " " + e.emoji).toLowerCase().includes(query),
    )) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = item.emoji;
      b.title = item.name;
      b.setAttribute("aria-label", "Insert " + item.name);
      b.onclick = () => insert(item.emoji, item.name);
      grid.append(b);
    }
  }
  $("emojiSearch").oninput = render;
  render();
}
