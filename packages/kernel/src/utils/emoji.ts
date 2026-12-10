/**
 * The emoji the ":" menu offers: the glyph, its name, then words people search by.
 * A short hand-kept list (the ones notes actually use), so it needs no package and works offline.
 */
const RAW = `
😀|grinning face|smile happy grin
😃|smiling face|happy joy open
😄|grinning eyes|laugh happy smile
😁|beaming face|grin teeth happy
😆|laughing|haha lol squint
😅|sweat smile|relief nervous phew
🤣|rolling on the floor laughing|rofl lol funny
😂|tears of joy|laugh cry funny lol
🙂|slightly smiling|smile fine
🙃|upside down face|silly sarcasm
😉|winking face|wink flirt
😊|smiling blush|happy proud shy
😇|angel halo|innocent blessed
🥰|smiling hearts|love adore crush
😍|heart eyes|love wow crush
🤩|star struck|wow amazing excited
😘|blowing kiss|kiss love
😋|yum|tasty delicious tongue
😛|tongue out|playful silly
😜|winking tongue|crazy joke silly
🤪|zany|crazy wild goofy
🤔|thinking|hmm wonder consider
🤨|raised eyebrow|doubt suspicious skeptical
😐|neutral face|meh blank
😑|expressionless|blank unamused
😶|no mouth|silent speechless
😏|smirk|sly smug
😒|unamused|bored annoyed
🙄|rolling eyes|whatever annoyed
😬|grimace|awkward oops
😌|relieved|calm peaceful
😔|pensive|sad thoughtful
😪|sleepy|tired snot
😴|sleeping|zzz sleep tired night
😷|mask|sick ill medical
🤒|thermometer face|sick fever ill
🤕|bandage|hurt injured
🤢|nauseated|sick gross
🤮|vomiting|sick ill
🥵|hot face|heat sweat summer
🥶|cold face|freezing winter
🥴|woozy|dizzy drunk
😵|dizzy face|knocked out
🤯|mind blown|exploding head shocked
🤠|cowboy|western hat
🥳|partying face|party celebrate birthday
😎|cool sunglasses|cool awesome
🤓|nerd|geek smart glasses
🧐|monocle|inspect curious
😕|confused|puzzled unsure
😟|worried|anxious concern
🙁|frowning|sad unhappy
😮|open mouth|surprised wow
😲|astonished|shocked amazed
😳|flushed|embarrassed blush
🥺|pleading|please puppy eyes
😦|frowning open mouth|worried
😨|fearful|scared afraid
😰|anxious sweat|nervous worried
😥|sad relieved|disappointed
😢|crying|sad tear
😭|loudly crying|sob sad tears
😱|screaming|scared shocked fear
😖|confounded|frustrated
😣|persevering|struggle
😞|disappointed|sad let down
😓|downcast sweat|hard work
😩|weary|tired exhausted
😫|tired face|exhausted fed up
🥱|yawning|bored sleepy tired
😤|steam from nose|triumph proud angry
😡|pouting|angry mad red
😠|angry|mad upset
🤬|cursing|swearing angry symbols
😈|smiling devil|evil mischief
💀|skull|dead death
☠️|skull and crossbones|danger poison
💩|poop|pile funny
🤡|clown|joker
👻|ghost|halloween boo
👽|alien|ufo space
🤖|robot|bot machine ai
🎃|pumpkin|halloween jack
👋|waving hand|hello hi bye wave
🤚|raised back of hand|stop
✋|raised hand|stop high five
🖐️|hand with fingers splayed|five
👌|ok hand|perfect fine
🤌|pinched fingers|italian
✌️|victory hand|peace two
🤞|crossed fingers|luck hope
🤟|love you gesture|rock
🤘|rock on|metal horns
🤙|call me|phone shaka
👈|pointing left|left
👉|pointing right|right
👆|pointing up|up
👇|pointing down|down
☝️|index up|one
👍|thumbs up|yes good approve like
👎|thumbs down|no bad dislike
✊|raised fist|power
👊|oncoming fist|punch bump
👏|clapping|applause bravo well done
🙌|raising hands|celebrate hooray
🙏|folded hands|thanks please pray
🤝|handshake|deal agreement
💪|flexed biceps|strong muscle
🧠|brain|mind smart think
👀|eyes|look watching see
👁️|eye|see
👂|ear|listen hear
👃|nose|smell
👄|mouth|lips
🗣️|speaking head|talk say
👤|bust in silhouette|person user
👥|busts in silhouette|people users group
🧑|person|adult
👶|baby|child infant
👩|woman|female
👨|man|male
👴|old man|grandfather
👵|old woman|grandmother
🧑‍💻|technologist|developer coder programmer
🧑‍🏫|teacher|school professor
🧑‍🎓|student|graduate school
🧑‍⚕️|health worker|doctor nurse
🧑‍🍳|cook|chef kitchen
🧑‍🔧|mechanic|repair
🧑‍🎨|artist|painter
❤️|red heart|love
🧡|orange heart|love
💛|yellow heart|love friendship
💚|green heart|love nature
💙|blue heart|love trust
💜|purple heart|love
🖤|black heart|love dark
🤍|white heart|love pure
🤎|brown heart|love
💔|broken heart|sad heartbreak
❣️|heart exclamation|love
💕|two hearts|love
💞|revolving hearts|love
💓|beating heart|love
💗|growing heart|love
💖|sparkling heart|love
💘|heart arrow|cupid love
💝|heart ribbon|gift love
💯|hundred|perfect score
💢|anger|mad
💥|collision|boom bang
💫|dizzy star|sparkle
💦|sweat droplets|water splash
💨|dashing|fast wind
💬|speech balloon|chat comment message
💭|thought balloon|think idea
💤|zzz|sleep
🐶|dog|puppy pet
🐱|cat|kitten pet
🐭|mouse|rodent
🐹|hamster|pet
🐰|rabbit|bunny
🦊|fox|animal
🐻|bear|animal
🐼|panda|animal
🐨|koala|animal
🐯|tiger|animal
🦁|lion|animal
🐮|cow|animal farm
🐷|pig|animal farm
🐸|frog|animal
🐵|monkey|animal
🙈|see no evil|monkey
🐔|chicken|animal farm
🐧|penguin|animal
🐦|bird|animal tweet
🦉|owl|wise night
🦄|unicorn|magic
🐝|bee|honey busy
🦋|butterfly|insect pretty
🐞|lady beetle|ladybug bug
🐛|bug|caterpillar insect
🐢|turtle|slow
🐍|snake|python
🐙|octopus|sea
🐠|tropical fish|sea
🐳|whale|sea ocean
🐬|dolphin|sea
🦈|shark|sea
🌱|seedling|plant grow sprout
🌲|evergreen tree|forest pine
🌳|deciduous tree|forest
🌴|palm tree|beach tropical
🌵|cactus|desert
🌷|tulip|flower spring
🌹|rose|flower love
🌻|sunflower|flower summer
🌼|blossom|flower
🍀|four leaf clover|luck
🍁|maple leaf|autumn fall
🍂|fallen leaf|autumn
🍄|mushroom|fungus
🌍|globe europe africa|world earth
🌎|globe americas|world earth
🌏|globe asia|world earth
🌙|crescent moon|night
⭐|star|favorite
🌟|glowing star|shine
✨|sparkles|magic new clean
⚡|lightning|bolt power fast
🔥|fire|hot lit flame
🌈|rainbow|pride colors
☀️|sun|sunny weather
⛅|sun behind cloud|weather
☁️|cloud|weather
🌧️|rain cloud|weather
⛈️|thunderstorm|weather
❄️|snowflake|winter cold
☃️|snowman|winter
🌊|water wave|sea ocean
💧|droplet|water
🍎|red apple|fruit
🍏|green apple|fruit
🍐|pear|fruit
🍊|orange|fruit tangerine
🍋|lemon|fruit
🍌|banana|fruit
🍉|watermelon|fruit summer
🍇|grapes|fruit wine
🍓|strawberry|fruit
🫐|blueberries|fruit
🍒|cherries|fruit
🍑|peach|fruit
🥭|mango|fruit
🍍|pineapple|fruit
🥥|coconut|fruit
🥝|kiwi|fruit
🍅|tomato|vegetable
🥑|avocado|fruit healthy
🥦|broccoli|vegetable
🥕|carrot|vegetable
🌽|corn|vegetable
🌶️|hot pepper|spicy chili
🥔|potato|vegetable
🍞|bread|toast bakery
🥐|croissant|bakery french
🥖|baguette|bread french
🧀|cheese|dairy
🥚|egg|breakfast
🍳|cooking|fried egg breakfast
🥓|bacon|breakfast
🍔|hamburger|burger food
🍟|french fries|chips food
🍕|pizza|food slice
🌭|hot dog|food
🥪|sandwich|lunch
🌮|taco|mexican food
🌯|burrito|mexican food
🥗|salad|healthy food
🍝|spaghetti|pasta food
🍜|ramen|noodles soup
🍣|sushi|japanese
🍱|bento|japanese lunch
🍛|curry|rice food
🍚|rice|food
🍦|ice cream|dessert
🍩|doughnut|dessert
🍪|cookie|dessert snack
🎂|birthday cake|party dessert
🍰|cake|dessert
🍫|chocolate|sweet
🍬|candy|sweet
🍿|popcorn|movie snack
☕|coffee|hot drink cafe
🍵|tea|hot drink
🥤|cup with straw|drink soda
🍺|beer|drink pub
🍷|wine|drink
🥂|clinking glasses|cheers celebrate
🍸|cocktail|drink
🧃|juice box|drink
💧|water|drop
⚽|soccer ball|football sport
🏀|basketball|sport
🏈|american football|sport
⚾|baseball|sport
🎾|tennis|sport
🏐|volleyball|sport
🏓|ping pong|table tennis sport
🥊|boxing glove|sport
🏊|swimming|sport pool
🚴|cycling|bike sport
🏃|running|run sport exercise
🧘|lotus position|yoga meditate
🏋️|weight lifting|gym exercise
🎯|bullseye|target goal dart
🎮|video game|gaming controller
🎲|dice|game random
♟️|chess pawn|game strategy
🎨|palette|art paint design
🎬|clapper board|movie film
🎤|microphone|sing karaoke
🎧|headphones|music listen
🎵|musical note|music
🎶|musical notes|music
🎸|guitar|music rock
🎹|piano|music keyboard
🥁|drum|music
🎷|saxophone|music jazz
📚|books|read study library
📖|open book|read
📕|closed book|read
📝|memo|note write pencil
✏️|pencil|write draw
🖊️|pen|write
🖋️|fountain pen|write
📌|pushpin|pin important
📍|round pushpin|location pin
📎|paperclip|attach
🖇️|linked paperclips|attach
✂️|scissors|cut
📏|ruler|measure
📐|triangle ruler|measure
🗂️|card index dividers|folders organize
📁|folder|files
📂|open folder|files
🗃️|card file box|archive
🗄️|file cabinet|archive
📅|calendar|date schedule
📆|tear off calendar|date
🗓️|spiral calendar|schedule
⏰|alarm clock|time wake
⏱️|stopwatch|timer
⏳|hourglass|time wait
⌛|hourglass done|time
🕐|one o clock|time
📊|bar chart|stats data report
📈|chart increasing|growth up stats
📉|chart decreasing|down stats
📋|clipboard|list checklist
📄|page|document
📃|page curl|document
📑|bookmark tabs|document
🔖|bookmark|save
🏷️|label|tag price
💰|money bag|cash rich
💵|dollar|cash money
💶|euro|cash money
💳|credit card|payment
🧾|receipt|bill invoice
💼|briefcase|work business
🏢|office building|work
🏠|house|home
🏡|house with garden|home
🏫|school|education
🏥|hospital|health
🏦|bank|money
🏪|convenience store|shop
🛒|shopping cart|buy groceries
🛍️|shopping bags|buy retail
📦|package|box delivery
🚚|delivery truck|shipping
✈️|airplane|travel flight
🚗|car|drive
🚕|taxi|car
🚌|bus|transport
🚆|train|transport
🚲|bicycle|bike
🛵|scooter|moped
🚀|rocket|launch fast startup
🛠️|hammer and wrench|tools fix build
🔧|wrench|tool fix
🔨|hammer|tool build
⚙️|gear|settings cog
🔩|nut and bolt|hardware
🧰|toolbox|tools
🔌|plug|electric power
🔋|battery|power charge
💡|light bulb|idea
🔦|flashlight|light
🕯️|candle|light
📱|mobile phone|smartphone
☎️|telephone|call
💻|laptop|computer
🖥️|desktop computer|pc
⌨️|keyboard|type
🖱️|computer mouse|click
🖨️|printer|print
💾|floppy disk|save
💿|optical disk|cd
📷|camera|photo
📸|camera flash|photo
🎥|movie camera|video
📹|video camera|record
📺|television|tv
📻|radio|audio
🎙️|studio microphone|podcast record
📡|satellite antenna|signal
🔍|magnifying glass|search find
🔎|magnifying glass right|search zoom
🔒|locked|secure private
🔓|unlocked|open
🔑|key|password access
🗝️|old key|secret
🛡️|shield|protect security
⚠️|warning|caution alert
🚫|prohibited|no forbidden
⛔|no entry|stop
❌|cross mark|no wrong delete
⭕|hollow red circle|ring
✅|check mark button|done yes complete
✔️|check mark|done yes
☑️|ballot box with check|done todo
❎|cross mark button|no
❓|red question mark|question
❔|white question mark|question
❗|red exclamation mark|important alert
❕|white exclamation mark|note
‼️|double exclamation|important
⁉️|exclamation question|what
➕|plus|add
➖|minus|subtract remove
✖️|multiply|times
➗|divide|math
♻️|recycling|green reuse
🔔|bell|notification alert
🔕|bell with slash|mute silent
📢|loudspeaker|announce
📣|megaphone|announce
🔊|speaker high volume|sound loud
🔇|muted speaker|silent
🏆|trophy|win prize champion
🥇|gold medal|first win
🥈|silver medal|second
🥉|bronze medal|third
🎖️|military medal|award
🏅|sports medal|award
🎁|wrapped gift|present birthday
🎈|balloon|party
🎉|party popper|celebrate congratulations tada
🎊|confetti ball|celebrate
🎀|ribbon|bow gift
🎄|christmas tree|holiday
🎅|santa|christmas
🧧|red envelope|gift luck
🪄|magic wand|magic
🧩|puzzle piece|jigsaw
🧪|test tube|science lab
🔬|microscope|science
🔭|telescope|space astronomy
💊|pill|medicine health
💉|syringe|vaccine medical
🩺|stethoscope|doctor health
🩹|adhesive bandage|fix
🧬|dna|science biology
🧲|magnet|attract
⚖️|balance scale|law justice
⚓|anchor|ship
🧭|compass|navigate direction
🗺️|world map|travel
🏔️|snow capped mountain|hiking
⛰️|mountain|hiking
🏖️|beach umbrella|vacation
🏕️|camping|outdoors
🗽|statue of liberty|new york
🗼|tokyo tower|japan
🎡|ferris wheel|fun
🎢|roller coaster|fun
💎|gem stone|diamond
👑|crown|king queen
👓|glasses|eyewear
🕶️|sunglasses|cool
🎒|backpack|school bag
👜|handbag|bag
👟|running shoe|sneaker
👠|high heeled shoe|shoe
👕|t shirt|clothes
👖|jeans|clothes
🧥|coat|clothes
🧣|scarf|winter
🧤|gloves|winter
🧢|baseball cap|hat
🎩|top hat|fancy
☂️|umbrella|rain
⏩|fast forward|next
⏪|rewind|back
▶️|play|start
⏸️|pause|wait
⏹️|stop|end
🔁|repeat|loop
🔀|shuffle|random
🔼|up|increase
🔽|down|decrease
⬆️|up arrow|up
⬇️|down arrow|down
⬅️|left arrow|back
➡️|right arrow|next forward
↔️|left right arrow|swap
🔄|counterclockwise arrows|refresh reload sync
↩️|return arrow|undo back
↪️|forward arrow|redo
🔴|red circle|stop dot
🟠|orange circle|dot
🟡|yellow circle|dot
🟢|green circle|go dot ok
🔵|blue circle|dot
🟣|purple circle|dot
⚫|black circle|dot
⚪|white circle|dot
🟥|red square|block
🟩|green square|block
🟦|blue square|block
🔺|red triangle up|up
🔻|red triangle down|down
©️|copyright|legal
®️|registered|legal
™️|trade mark|brand
🆗|ok button|fine
🆕|new button|fresh
🆓|free button|no cost
🆘|sos|help emergency
🔜|soon|arrow
🏁|chequered flag|finish race
🚩|triangular flag|mark milestone
🏳️|white flag|surrender
🏴|black flag|pirate
🇬🇧|flag united kingdom|uk britain
🇺🇸|flag united states|usa america
🇪🇺|flag european union|europe
🇯🇵|flag japan|japanese
🇮🇳|flag india|indian
🇨🇳|flag china|chinese
🇰🇷|flag south korea|korean
`;

export interface Emoji {
	glyph: string;
	name: string;
	words: string;
}

export const EMOJI: Emoji[] = RAW.trim()
	.split("\n")
	.map((line) => {
		const [glyph = "", name = "", words = ""] = line.split("|");

		return { glyph, name, words };
	})
	.filter((emoji) => emoji.glyph && emoji.name);

/** The emoji for a typed word: names that start with it first, then the rest. */
export function findEmoji(query: string, limit = 12): Emoji[] {
	const needle = query.trim().toLowerCase().replaceAll("_", " ");
	if (!needle) return [];
	const starts: Emoji[] = [];
	const contains: Emoji[] = [];
	for (const emoji of EMOJI) {
		const hay = `${emoji.name} ${emoji.words}`.toLowerCase();
		if (
			emoji.name.startsWith(needle) ||
			emoji.words.split(" ").includes(needle)
		)
			starts.push(emoji);
		else if (hay.includes(needle)) contains.push(emoji);
	}

	return [...starts, ...contains].slice(0, limit);
}

/** The five skin tone modifiers; tone 0 is the plain yellow one. */
const TONES = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];

/** Dot colours for the tone row, in the same order as the modifiers. */
export const TONE_COLORS = [
	"#FFC83D",
	"#FADCBC",
	"#E0BB95",
	"#BF8F68",
	"#9B643D",
	"#594539",
];

const BASE = /^\p{Emoji_Modifier_Base}️?$/u;

/** Hands and people take a tone; faces, objects and joined sequences do not. */
export function takesTone(glyph: string) {
	return BASE.test(glyph);
}

export function withTone(glyph: string, tone: number) {
	if (!tone || !takesTone(glyph)) return glyph;

	return glyph.replace("️", "") + (TONES[tone] ?? "");
}

const TONE_KEY = "notables.emoji-tone";
const RECENT_KEY = "notables.emoji-recent";

export function loadTone() {
	const tone = Number(localStorage.getItem(TONE_KEY));

	return tone >= 0 && tone <= 5 ? tone : 0;
}

export function saveTone(tone: number) {
	localStorage.setItem(TONE_KEY, String(tone));
}

/** The last emoji picked, newest first (always the plain glyph, so a tone change applies to them too). */
export function recentEmoji(): Emoji[] {
	try {
		const glyphs: string[] = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");

		return glyphs
			.map((glyph) => EMOJI.find((emoji) => emoji.glyph === glyph))
			.filter((emoji): emoji is Emoji => Boolean(emoji));
	} catch {
		return [];
	}
}

export function rememberEmoji(glyph: string) {
	const glyphs = recentEmoji()
		.map((emoji) => emoji.glyph)
		.filter((known) => known !== glyph);
	localStorage.setItem(RECENT_KEY, JSON.stringify([glyph, ...glyphs].slice(0, 8)));
}
