<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use MongoDB\Laravel\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    public $connection = 'mongodb';

    protected $fillable = [
        'userId',
        'status',
        'total',
        'createdAt',
        'address',
        'payment',
        'items',
    ];

    protected $casts = [
        'createdAt' => 'datetime',
    ];

    const UPDATED_AT = null;

    public function user()
    {
        return $this->hasOne(User::class, '_id', 'userId');
    }
}
