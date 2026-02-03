<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    public function run(): void
    {
        User::all()
            ->shuffle()
            ->slice(0, 30000)
            ->each(function (User $user) {
                $address = Address::where('user_id', $user->id)->inRandomOrder()->first()
                    ?? Address::factory()->create(['user_id' => $user->id]);
                $paymentMethod = PaymentMethod::where('user_id', $user->id)->inRandomOrder()->first()
                    ?? PaymentMethod::factory()->create(['user_id' => $user->id]);

                Order::factory()
                    ->count(fake()->numberBetween(3, 7))
                    ->create([
                        'user_id' => $user->id,
                        'address_id' => $address->id,
                        'payment_method_id' => $paymentMethod->id
                    ])
                    ->each(function ($order) {
                        \App\Models\OrderItem::factory()
                            ->count(fake()->numberBetween(1, 5))
                            ->create([
                                'order_id' => $order->id
                            ]);
                    });
            });
    }
}
