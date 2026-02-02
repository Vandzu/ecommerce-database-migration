<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CreditCardDetail extends Model
{
    use HasFactory;

    protected $fillable = [
        'payment_method_id',
        'card_holder_name',
        'card_number',
        'expiration_month',
        'expiration_year',
        'brand',
        'last_four_digits',
    ];

    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }
}
