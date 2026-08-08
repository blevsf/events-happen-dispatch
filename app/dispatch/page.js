import { getDispatchSession } from "@/lib/auth";
import { listCompanies, listDrivers, listOrders } from "@/lib/data";
import DispatchLoginForm from "./DispatchLoginForm";
import DispatchApp from "./DispatchApp";

export const dynamic = "force-dynamic";

export default async function DispatchPage() {
  const session = getDispatchSession();
  if (!session) return <DispatchLoginForm />;

  const [companies, drivers, orders] = await Promise.all([listCompanies(), listDrivers(), listOrders()]);

  return <DispatchApp initialCompanies={companies} initialDrivers={drivers} initialOrders={orders} />;
}
