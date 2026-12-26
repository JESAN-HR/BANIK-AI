import { Shell } from "./shell"
import { Dashboard, Inbox } from "./sales"
import { Inventory, Policies } from "./catalog"
import { Orders, Payments, Fulfillment } from "./orders"
import { Guided } from "./guided"
import { Judge, Admin, Audit, Settings } from "./governance"
import { Knowledge, Live, Marketing, Customers, Resellers, Support } from "./extras"
import { Docs } from "./docs"
export function Routes({ path }: { path: string }) {
  const pages: Record<string, React.ReactNode> = {
    "/app": <Dashboard />,
    "/app/inbox": <Inbox />,
    "/app/orders": <Orders />,
    "/app/inventory": <Inventory />,
    "/app/policies": <Policies />,
    "/app/payments": <Payments />,
    "/app/fulfillment": <Fulfillment />,
    "/app/live": <Live />,
    "/app/marketing": <Marketing />,
    "/app/customers": <Customers />,
    "/app/resellers": <Resellers />,
    "/app/support": <Support />,
    "/app/analytics": <Dashboard analytics />,
    "/app/knowledge": <Knowledge />,
    "/app/settings": <Settings />,
    "/demo-user": <Guided />,
    "/demo-admin": <Admin guided />,
    "/admin": <Admin />,
    "/judge": <Judge />,
    "/audit": <Audit />,
  }
  return <Shell>{pages[path] || <Docs />}</Shell>
}
