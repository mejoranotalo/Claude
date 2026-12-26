// Une page.html + app.js con el kit de Anatomy (MIT, github.com/wheresryan22/anatomy): node build.mjs <carpeta de anatomy>
import { readFileSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const kit = process.argv[2], here = import.meta.dirname, read = (f) => readFileSync(join(here, f), "utf8");
const js = readFileSync(join(kit, "kit/iso-kit.mjs"), "utf8").replace(/^export /gm, "").replace(/<\/(script)/gi, "<\\/$1");
writeFileSync(join(here, "index.html"), read("page.html").replace("/*KITCSS*/", () => readFileSync(join(kit, "kit/iso.css"), "utf8")).replace("/*KIT*/", () => "/* Anatomy iso-kit, MIT, github.com/wheresryan22/anatomy */\n" + js).replace("/*APP*/", () => read("app.js")));
