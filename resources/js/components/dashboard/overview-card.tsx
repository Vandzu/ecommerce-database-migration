interface Props {
  title: string;
  value: string | number;
}

export default function OverviewCard({ title, value }: Props) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded shadow p-4 text-center">
      <h2 className="text-sm font-medium text-gray-500 dark:text-gray-300">
        {title}
      </h2>
      <p className="text-xl font-bold mt-2">{value}</p>
    </div>
  );
}
