<?php

namespace Database\Factories;

use App\Models\CreditCardDetail;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

class CreditCardDetailFactory extends Factory
{
    protected $model = CreditCardDetail::class;

    public function definition(): array
    {
        $cardNumber = $this->faker->creditCardNumber();
        return [
            'payment_method_id' => PaymentMethod::factory(),
            'card_holder_name' => $this->faker->name(),
            'card_number' => Hash::make($cardNumber),
            'expiration_month' => str_pad($this->faker->numberBetween(1, 12), 2, '0', STR_PAD_LEFT),
            'expiration_year' => now()->addYears(3)->format('Y'),
            'brand' => $this->faker->creditCardType(),
            'last_four_digits' => substr($cardNumber, -4),
        ];
    }
}
