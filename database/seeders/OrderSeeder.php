<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    public function run(): void
    {
        $userIds = User::query()
            ->pluck('id')
            ->shuffle()
            ->slice(0, 30000)
            ->values();

        $addresses = Address::query()
            ->whereIn('user_id', $userIds)
            ->get()
            ->groupBy('user_id');

        $paymentMethods = PaymentMethod::query()
            ->whereIn('user_id', $userIds)
            ->get()
            ->groupBy('user_id');

        $allOrderItems = [];

        foreach ($userIds as $userId) {
            $address = $addresses->get($userId)?->random()
                ?? Address::factory()->create(['user_id' => $userId]);

            $paymentMethod = $paymentMethods->get($userId)?->random()
                ?? PaymentMethod::factory()->create(['user_id' => $userId]);

            $orders = Order::factory()
                ->count(fake()->numberBetween(3, 7))
                ->create([
                    'user_id' => $userId,
                    'address_id' => $address->id,
                    'payment_method_id' => $paymentMethod->id
                ]);

            foreach ($orders as $order) {
                $itemCount = fake()->numberBetween(1, 5);
                for ($i = 0; $i < $itemCount; $i++) {
                    $allOrderItems[] = [
                        'order_id' => $order->id,
                        'product_id' => Product::inRandomOrder()->first()?->id ?? Product::factory(),
                        'quantity' => fake()->numberBetween(1, 5),
                        'unit_price' => fake()->randomFloat(2, 10, 1000),
                        'created_at' => now()
                    ];
                }

                if (count($allOrderItems) >= 5000) {
                    \App\Models\OrderItem::insert($allOrderItems);
                    $allOrderItems = [];
                }
            }
        }

        if (!empty($allOrderItems)) {
            \App\Models\OrderItem::insert($allOrderItems);
        }
    }
}
