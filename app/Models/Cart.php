<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cart extends Model
{
    protected $table = 'carts';


    public function cartItems()
    {
        return $this->hasMany(CartItem::class)->with('product.firstImage');
    }

    public function address()
    {
        return $this->hasOne(Address::class, 'id', 'address_id');
    }

    public function paymentMethod()
    {
        return $this->hasOne(PaymentMethod::class, 'id', 'payment_method_id');
    }

    public function total()
    {
        return $this->cartItems->sum(function ($item) {
            return $item->product->price * $item->quantity;
        });
    }

    protected $fillable = [
        'user_id',
        'address_id',
        'payment_method_id'
    ];

    const CREATED_AT = null;
    const UPDATED_AT = null;
}
