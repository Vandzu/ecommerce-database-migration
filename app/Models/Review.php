<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use MongoDB\Laravel\Eloquent\Model;

class Review extends Model
{
    use HasFactory;
    
    public $connection = 'mongodb';
    protected $table = 'reviews';

    protected $fillable = [
        'orderId',
        'productId',
        'rating',
        'comment',
        'createdAt',
        'updatedAt'
    ];

    protected $casts = [
        'createdAt' => 'datetime',
        'updatedAt' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class, 'orderId', '_id');
    }

    public function product()
    {
        return $this->belongsTo(Product::class, 'productId', '_id');
    }
}
