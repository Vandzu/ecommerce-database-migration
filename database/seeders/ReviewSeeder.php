<?php

namespace Database\Seeders;

use App\Models\OrderItem;
use App\Models\Review;
use Illuminate\Database\Seeder;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $orderItems = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->leftJoin('reviews', 'order_items.id', '=', 'reviews.order_item_id')
            ->where('reviews.id', null)
            ->get([
                'orders.user_id',
                'order_items.id'
            ]);

        foreach ($orderItems as $orderItem) {
            if (fake()->boolean(50)) {
                Review::factory()->create([
                    'order_item_id' => $orderItem->id,
                ]);
            }
        }
    }
}
