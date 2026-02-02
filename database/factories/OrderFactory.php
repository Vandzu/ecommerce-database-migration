<?php

namespace Database\Factories;

use App\Models\Address;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class OrderFactory extends Factory
{
    protected $model = Order::class;

    public function definition(): array
    {
        return [
            'status' => fake()->randomElement([
                'pending',
                'processing_payment',
                'paid',
                'processing_order',
                'shipped',
                'delivered',
                'canceled',
                'refunded',
                'failed',
                'returned'
            ]),
            'total' => fake()->randomFloat(2, 50, 5000),
        ];
    }
}
