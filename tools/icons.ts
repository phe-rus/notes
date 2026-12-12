// bun tools/icons.ts
// The master is the approved SVG from snapshots/canvas/project/LogoFinal.dc.html.
import { cpSync, mkdirSync, mkdtempSync, readdirSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
// Reuse the image converter already installed with the website's Wrangler tools.
const website = createRequire(join(root, "www/package.json"));
const wrangler = createRequire(website.resolve("wrangler/package.json"));
const miniflare = createRequire(wrangler.resolve("miniflare"));
const sharp = miniflare("sharp");
const temp = mkdtempSync(join(tmpdir(), "notables-icons-"));
const icons = join(root, "notes/src-tauri/icons");
const res = join(root, "notes/src-tauri/gen/android/app/src/main/res");
const store = join(root, "snapshots/store/icons");
const master = await Bun.file(join(store, "master.svg")).text();
const glyph = master.match(/<svg x="4"[\s\S]*?<\/svg>/)?.[0];
const definitions = master.match(/<defs>[\s\S]*?<\/defs>/)?.[0];
const bands = master.match(/<g clip-path=[\s\S]*?<\/g>/)?.[0];
if (!glyph || !definitions || !bands) throw new Error("Canvas master structure changed");
const wrap = (body: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 200 200">${body}</svg>`;
const fullBleed = master.replace('rx="46"', 'rx="0"');
const app = await sharp(Buffer.from(fullBleed)).removeAlpha().png().toBuffer();
await sharp(Buffer.from(master)).png().toFile(join(temp, "master.png"));
await sharp(Buffer.from(wrap(definitions + bands).replace('rx="46"', 'rx="0"')))
	.png().toFile(join(temp, "bands.png"));
await sharp(Buffer.from(wrap(glyph))).png().toFile(join(temp, "glyph.png"));
await Bun.write(join(temp, "manifest.json"), JSON.stringify({
	default: "master.png",
	android_bg: "bands.png",
	android_fg: "glyph.png",
	android_fg_scale: 71,
}));
const generated = join(temp, "generated");
const command = Bun.spawn([
	process.execPath, "run", "tauri", "icon", join(temp, "manifest.json"), "-o", generated,
], { cwd: join(root, "notes"), stdout: "pipe", stderr: "pipe" });
const [stdout, stderr, code] = await Promise.all([
	new Response(command.stdout).text(), new Response(command.stderr).text(), command.exited,
]);
if (code !== 0) throw new Error(stdout + stderr);
for (const file of readdirSync(generated, { withFileTypes: true })) {
	if (file.isFile()) cpSync(join(generated, file.name), join(icons, file.name));
}
await sharp(Buffer.from(master)).resize(64, 64).png().toFile(join(icons, "64x64.png"));
// iOS supplies its own corner mask. Keep the whole tile opaque and full bleed.
for (const file of readdirSync(join(generated, "ios"))) {
	const { width, height } = await sharp(join(generated, "ios", file)).metadata();
	await sharp(app).resize(width, height).removeAlpha().png()
		.toFile(join(icons, "ios", file));
}
cpSync(join(generated, "android"), res, { recursive: true });
cpSync(join(res, "mipmap-anydpi-v26/ic_launcher.xml"),
	join(res, "mipmap-anydpi-v26/ic_launcher_round.xml"));
// Preserve the existing 72dp mark inside Android's 288dp splash canvas.
const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 288 288">${master
	.replace('<svg ', '<svg x="108" y="108" ')
	.replace('width="1024" height="1024"', 'width="72" height="72"')}</svg>`;
for (const [density, scale] of [
	["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4],
] as const) {
	const dir = join(res, `drawable-${density}`);
	mkdirSync(dir, { recursive: true });
	await sharp(Buffer.from(splash)).resize(288 * scale, 288 * scale)
		.png().toFile(join(dir, "splash_mark.png"));
}
for (const file of ["ic_launcher_n.xml", "ic_launcher_bands.xml", "splash_mark.xml"]) {
	const path = join(res, "drawable", file);
	if (await Bun.file(path).exists()) unlinkSync(path);
}
for (const [name, size] of [["google-play-512.png", 512], ["app-store-1024.png", 1024]] as const) {
	await sharp(app).resize(size, size).removeAlpha().png().toFile(join(store, name));
}
const webMark = master.replace('<svg ', '<svg role="img" aria-label="Notables" ');
for (const file of ["mark.svg", "favicon.svg"]) {
	await Bun.write(join(root, "notes/public", file), webMark);
}
console.log("Generated desktop, iOS, Android, splash and store icons from the canvas master.");
