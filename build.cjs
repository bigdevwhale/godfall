// Portable file for offline play. Run "node build.cjs" from any folder.
const fs = require("node:fs");
const path = require("node:path");
const read = (file) => fs.readFileSync(path.resolve(__dirname, file), "utf8");
const css = read("style.css").replace(/url\(["']?(assets\/[\w-]+\.(png|ttf))["']?\)/g, (_, src, ext) => {
  const type = ext === "ttf" ? "font/ttf" : "image/png";
  return (
    "url(data:" + type + ";base64," + fs.readFileSync(path.join(__dirname, src)).toString("base64") + ")"
  );
});
const licenses = ["Alegreya"]
  .map((f) => read("assets/" + f + ".txt"))
  .join("\n");
const html = read("index.html")
  .replace(
    /(src|srcset)="(assets\/[\w-]+\.png)"/g,
    (_, attr, src) =>
      attr + '="data:image/png;base64,' + fs.readFileSync(path.join(__dirname, src)).toString("base64") + '"',
  )
  .replace("</head>", () => '<script type="text/plain" id="font-licenses">' + licenses + "</script></head>")
  .replace(/<link[^>]+style\.css[^>]*>/, () => "<style>" + css + "</style>")
  .replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, file) => "<script>" + read(file) + "</script>");
if (html.includes("assets/") || html.includes("<script src=")) throw Error("External dependency");
fs.writeFileSync(path.resolve(__dirname, process.argv[2] || "../Godfall.html"), html);
