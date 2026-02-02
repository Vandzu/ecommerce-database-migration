<?php

namespace Database\Factories;

use App\Models\PixDetail;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

class PixDetailFactory extends Factory
{
    protected $model = PixDetail::class;

    public function definition(): array
    {
        return [
            'payment_method_id' => PaymentMethod::factory(),
            'qr_code' => $this->faker->uuid(),
            'expiration_datetime' => $this->faker->dateTimeBetween('+1 hour', '+2 days'),
        ];
    }
}
