<?php

namespace Database\Factories;

use App\Enums\PaymentMethodEnum;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class PaymentMethodFactory extends Factory
{
    protected $model = PaymentMethod::class;

    public function definition(): array
    {
        return [
            'user_id' => User::inRandomOrder()->first()->id,
            'type' => $this->faker->numberBetween(PaymentMethodEnum::CREDIT_CARD->value, PaymentMethodEnum::BANK_TICKET->value),
        ];
    }
}
