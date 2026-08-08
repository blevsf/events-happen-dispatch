import { getDriverSession } from "@/lib/auth";
import { getDriver, listOrders, listCompanies } from "@/lib/data";
import DriverLoginForm from "./DriverLoginForm";
import DriverApp from "./DriverApp";

export const dynamic = "force-dynamic";

export default async function DriverPage() {
  const session = getDriverSession();
  if (!session) return <DriverLoginForm />;

  const [driver, orders, companies] = await Promise.all([
    getDriver(session.driverId),
    listOrders({ driverId: session.driverId }),
    listCompanies(),
  ]);

  return <DriverApp driver={driver} initialOrders={orders} companies={companies} />;
}
