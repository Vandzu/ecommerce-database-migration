<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Notifications\Notifiable;
use MongoDB\Laravel\Auth\User as Authenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The MongoDB connection.
     */
    public $connection = 'mongodb';

    /**
     * The MongoDB timestamp field names.
     */
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    /**
     * The model's default values for attributes.
     *
     * @var array
     */
    protected $attributes = [
        'isAdmin' => false,
        'addresses' => [],
        'paymentMethods' => [],
        'cart' => [],
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'emailVerifiedAt',
        'password',
        'isAdmin',
        'rememberToken',
        'addresses',
        'paymentMethods',
        'cart'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    // protected $hidden = [
    //     // 'password',
    //     'remember_token',
    // ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'emailVerifiedAt' => 'datetime',
            'password' => 'hashed',
            'isAdmin' => 'boolean',
        ];
    }

    /**
     * Attribute accessors for backward compatibility with snake_case.
     */
    public function getEmailVerifiedAtAttribute($value)
    {
        return $this->attributes['emailVerifiedAt'] ?? null;
    }

    public function setEmailVerifiedAtAttribute($value)
    {
        $this->attributes['emailVerifiedAt'] = $value;
    }

    public function getIsAdminAttribute($value)
    {
        return $this->attributes['isAdmin'] ?? false;
    }

    public function setIsAdminAttribute($value)
    {
        $this->attributes['isAdmin'] = $value;
    }

    public function getRememberTokenAttribute($value)
    {
        return $this->attributes['rememberToken'] ?? null;
    }

    public function setRememberTokenAttribute($value)
    {
        $this->attributes['rememberToken'] = $value;
    }

    public function getCreatedAtAttribute($value)
    {
        return $this->attributes['createdAt'] ?? null;
    }

    public function getUpdatedAtAttribute($value)
    {
        return $this->attributes['updatedAt'] ?? null;
    }

    /**
     * Calculate the total value of the embedded cart using product prices.
     */
    public function cartTotal(): float
    {
        $items = $this->cart['items'] ?? [];

        if (empty($items)) {
            return 0.0;
        }

        $productIds = collect($items)
            ->pluck('productId')
            ->filter()
            ->map(fn($id) => (string) $id)
            ->toArray();

        $products = Product::whereIn('_id', $productIds)
            ->get()
            ->keyBy(fn($product) => (string) $product->_id);

        return collect($items)->reduce(function ($total, $item) use ($products) {
            $productId = isset($item['productId']) ? (string) $item['productId'] : null;
            $product = $productId ? $products->get($productId) : null;

            if (!$product) {
                return $total;
            }

            $quantity = (int) ($item['quantity'] ?? 0);

            return $total + ($product->price * $quantity);
        }, 0.0);
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'userId', '_id');
    }
}
