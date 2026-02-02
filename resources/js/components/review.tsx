import { Star } from "lucide-react";

interface ReviewProps {
  rating: number;
  max?: number;
}

export default function Review({ rating, max = 5 }: ReviewProps) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: max }).map((_, index) => {
        const filled = index < rating;
        return (
          <Star
            key={index}
            size={16}
            className={filled ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
          />
        );
      })}
    </div>
  );
}
