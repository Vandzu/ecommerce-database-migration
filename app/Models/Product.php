<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use MongoDB\Laravel\Eloquent\Model;

class Product extends Model
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory;

    public $connection = 'mongodb';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'description',
        'price',
        'stock',
        'categoryId',
        'brandId',
        'active',
        'createdAt',
        'updatedAt',
        'images'
    ];

    protected $casts = [
        'createdAt' => 'datetime',
        'updatedAt' => 'datetime',
        'active' => 'boolean',
    ];

    public function toArray()
    {
        return [
            'id' => (string) $this->_id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => $this->price,
            'stock' => $this->stock,
            'category_id' => (string) $this->categoryId,
            'brand_id' => (string) $this->brandId,
            'active' => $this->active,
            'images' => $this->images,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt,
        ];
    }

    public function category()
    {
        return $this->belongsTo(Category::class, 'categoryId', '_id');
    }

    public function brand()
    {
        return $this->belongsTo(Brand::class, 'brandId', '_id');
    }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'productId', '_id');
    }

    public function decrement($field, $amount = 1, array $options = [])
    {
        if ($field !== 'stock') {
            throw new \InvalidArgumentException("Decrement is only supported for the 'stock' field.");
        }

        if ($this->$field < $amount) {
            throw new \RuntimeException("Insufficient stock to decrement by {$amount}.");
        }

        $this->$field -= $amount;
        $this->save();
    }
}
