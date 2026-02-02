<?php

namespace Database\Factories;

use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

class PaymentFactory extends Factory
{
    protected $model = Payment::class;

    public function definition(): array
    {
        return [
            'transaction_id' => $this->faker->uuid(),
            'paid_at' => $this->faker->dateTimeBetween('-1 week', 'now'),
        ];
    }
}
