import { watch } from "fs";

async function build() {
  const result = await Bun.build({
    entrypoints: ["./src/main.ts"],
    outdir: ".",
    naming: "[dir]/bundle.js",
    target: "browser",
  });
  if (!result.success) {
    for (const msg of result.logs) console.error(msg);
  } else {
    console.log(`✓ bundle.js rebuilt at ${new Date().toLocaleTimeString()}`);
  }
}

await build();

const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = Bun.file("." + path);
    if (await file.exists()) {
      return new Response(file);
    }
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`\n🚀 Oliver running at http://localhost:${server.port}\n`);

watch("./src", { recursive: true }, async (_, filename) => {
  console.log(`♻  ${filename} changed — rebuilding...`);
  await build();
});
