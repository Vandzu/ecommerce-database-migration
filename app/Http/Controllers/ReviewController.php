<?php

namespace App\Http\Controllers;

use App\Models\Review;
use Illuminate\Http\Request;
use Inertia\Inertia;
use MongoDB\BSON\ObjectId;

class ReviewController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('review/index-reviews', [
            'reviews' => $request->user()
                ->reviews()
                ->with('product')
                ->get(),
        ]);
    }

    public function store(Request $request)
    {
        Review::create([
            'orderId' => new ObjectId($request->orderId),
            'productId' => new ObjectId($request->productId),
            'rating' => $request->rating,
            'comment' => $request->comment,
            'createdAt' => now(),
            'updatedAt' => now(),
        ]);

        return redirect()->route('orders');
    }

    public function update(Request $request, string $reviewId)
    {
        $validated = $request->validate([
            'rating' => 'integer|min:1|max:5',
            'comment' => 'string|nullable',
        ]);

        Review::find($reviewId)->update([
            'rating' => $validated['rating'],
            'comment' => $validated['comment'],
        ]);

        return redirect()->route('orders');
    }

    public function storeApi(Request $request)
    {
        $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'string|nullable',
        ]);

        $review = Review::create([
            'orderId' => new ObjectId($request->orderId),
            'productId' => new ObjectId($request->productId),
            'rating' => $request->rating,
            'comment' => $request->comment,
            'createdAt' => now(),
            'updatedAt' => now(),
        ]);

        return response()->json($review, 201);
    }

    public function updateApi(Request $request, string $reviewId)
    {
        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'string|nullable',
        ]);

        $review = Review::find($reviewId);
        $review->update([
            'rating' => $validated['rating'],
            'comment' => $validated['comment'],
        ]);

        return response()->json($review, 200);
    }
}
