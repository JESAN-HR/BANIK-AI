import Client from "../client"
import { routes } from "../../lib/routes"
export const dynamicParams = false
export function generateStaticParams() {
  return routes.map((route) => ({ path: route ? route.split("/") : [] }))
}
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  return <Client path={"/" + ((await params).path || []).join("/")} />
}
