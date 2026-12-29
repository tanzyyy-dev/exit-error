import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const html = read("index.html")
  .replace(
    /<script [^>]*src="([^"]+\.js)"><\/script>/,
    (_, path) =>
      '<script type="module">\n/*' +
      read("THREE-LICENSE.txt") +
      "*/\n" +
      read(path).replaceAll(/<\/script/gi, "<\\/script") +
      "\n</script>",
  )
  .replace(
    /<link [^>]*href="([^"]+\.css)"[^>]*>/,
    (_, path) => "<style>" + read(path) + "</style>",
  );
if (
  html.includes("./assets/") ||
  !html.includes("<style>") ||
  !html.includes("three.js authors")
)
  throw new Error("Unexpected bundler output");
writeFileSync("dist/EXIT-ERROR.html", html);
