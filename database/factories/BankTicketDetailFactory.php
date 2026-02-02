<?php

namespace Database\Factories;

use App\Models\BankTicketDetail;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

class BankTicketDetailFactory extends Factory
{
    protected $model = BankTicketDetail::class;

    public function definition(): array
    {
        return [
            'payment_method_id' => PaymentMethod::factory(),
            'barcode' => $this->faker->ean13(),
            'url' => $this->faker->url(),
            'expiration_date' => $this->faker->dateTimeBetween('+1 week', '+1 month'),
        ];
    }
}
