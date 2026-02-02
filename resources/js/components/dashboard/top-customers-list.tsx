import { TopCustomers } from "@/types";

export default function TopCustomersList({ data }: { data: TopCustomers[] }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
      <h2 className="text-lg font-semibold mb-2">Top Clientes</h2>
      <ul className="divide-y divide-gray-200 dark:divide-gray-700">
        {data.map((user) => (
          <li key={user.id} className="py-2">
            <p className="font-medium">{user.name}</p>
            <p className="text-sm text-gray-500">
              Pedidos: {user.orders_count} | R${" "}
              {parseFloat(user.total_spent).toFixed(2)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
