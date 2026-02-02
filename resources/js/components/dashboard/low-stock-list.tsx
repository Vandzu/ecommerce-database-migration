import { LowStock } from "@/types";

export default function LowStockList({ data }: { data: LowStock[] }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
      <h2 className="text-lg font-semibold mb-2">Estoque Baixo</h2>
      <ul className="divide-y divide-gray-200 dark:divide-gray-700">
        {data.map((item) => (
          <li key={item.id} className="py-2 flex justify-between">
            <span>{item.name}</span>
            <span className="font-bold">{item.stock}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
