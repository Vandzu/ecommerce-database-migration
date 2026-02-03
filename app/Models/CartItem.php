<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class CartItem extends Model
{
    protected $table = 'cart_items';

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    protected $fillable = [
        'product_id',
        'quantity',
        'cart_id'
    ];

    const UPDATED_AT = null;
}
