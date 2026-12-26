import { cpSync, writeFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
const root = ".vercel/output"
const dirs = []
function scan(path, route = "") {
  const names = readdirSync(path, { withFileTypes: true })
  if (names.some((n) => n.name === "index.html")) dirs.push(route)
  for (const n of names)
    if (n.isDirectory() && n.name !== "_next") scan(join(path, n.name), route + "/" + n.name)
}
scan("out")
mkdirSync(root, { recursive: true })
cpSync("out", root + "/static", { recursive: true })
const routes = [
  {
    src: "/(.*)",
    headers: {
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
    },
    continue: true,
  },
  ...dirs.map((x) => ({ src: x ? x + "/?$" : "/$", dest: x + "/index.html" })),
  { handle: "filesystem" },
  { src: "/(.*)", dest: "/404.html", status: 404 },
]
writeFileSync(root + "/config.json", JSON.stringify({ version: 3, routes }))
console.log(dirs.length + " exported routes packaged for static deployment")
