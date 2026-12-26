import http from "node:http"
import { readFile, stat } from "node:fs/promises"
import path from "node:path"
const root = path.resolve("out")
const types = {
  ".svg": "image/svg+xml",
  ".js": "application/javascript",
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".ico": "image/x-icon",
}
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost")
      let file = path.resolve(root, "." + decodeURIComponent(url.pathname))
      if (file !== root && !file.startsWith(root + path.sep)) throw Error()
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html")
      const data = await readFile(file)
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" })
      res.end(data)
    } catch {
      res.writeHead(404, { "Content-Type": "text/html" })
      res.end(await readFile(path.join(root, "404.html")).catch(() => "Not found"))
    }
  })
  .listen(Number(process.env.PORT || 4173), "127.0.0.1", () =>
    console.log("Serving local export on 127.0.0.1"),
  )
