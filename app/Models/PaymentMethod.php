<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PaymentMethod extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'type',
    ];

    public function creditCardDetails(): HasOne
    {
        return $this->hasOne(CreditCardDetail::class);
    }

    public function pixDetails(): HasOne
    {
        return $this->hasOne(PixDetail::class);
    }

    public function bankTicketDetails(): HasOne
    {
        return $this->hasOne(BankTicketDetail::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    const TYPE_CREDIT_CARD = 1;
    const TYPE_PIX = 2;
    const TYPE_BOLETO = 3;
}
