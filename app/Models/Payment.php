<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'transaction_id',
        'paid_at',
    ];

    public function order(): HasOne
    {
        return $this->hasOne(Order::class);
    }

    const CREATED_AT = null;
    const UPDATED_AT = null;
}
