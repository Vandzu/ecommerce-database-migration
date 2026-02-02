import { useState } from "react";
import { Star } from "lucide-react";

interface InteractiveReviewProps {
  max?: number;
  initialValue?: number;
  onChange?: (value: number) => void;
}

export default function InteractiveReview({ 
  max = 5, 
  initialValue = 0, 
  onChange 
}: InteractiveReviewProps) {
  const [rating, setRating] = useState(initialValue);
  const [hover, setHover] = useState(0);

  const handleClick = (value: number) => {
    setRating(value);
    onChange?.(value);
  };

  return (
    <div className="flex items-center gap-1 cursor-pointer">
      {Array.from({ length: max }).map((_, index) => {
        const starValue = index + 1;
        const isFilled = starValue <= (hover || rating);

        return (
          <Star
            key={index}
            size={20}
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(0)}
            onClick={() => handleClick(starValue)}
            className={isFilled ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
          />
        );
      })}
    </div>
  );
}
