<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use MongoDB\BSON\UTCDateTime;
use MongoDB\BSON\ObjectId;

return new class extends Migration
{
    public $connection = 'mongodb';

    public function up(): void
    {
        $pgsql = DB::connection('pgsql');
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();

        echo "Migrando users...\n";
        $users = $pgsql->table('users')
        ->leftJoin('carts', 'users.id', '=', 'carts.user_id')
        ->get([
            'users.*',
            'carts.id as cart_id',
            'carts.address_id',
            'carts.payment_method_id',
        ]);
        foreach ($users as $user) {
            $hexId = str_pad(dechex($user->id), 24, '0', STR_PAD_LEFT);
            $mongoId = new ObjectId($hexId);
            $addresses = $pgsql->table('addresses')
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($addr) {
                    $addrHexId = str_pad(dechex($addr->id), 24, '0', STR_PAD_LEFT);
                    return [
                        '_id' => new ObjectId($addrHexId),
                        'street' => $addr->street,
                        'number' => $addr->number,
                        'complement' => $addr->complement,
                        'district' => $addr->district,
                        'city' => $addr->city,
                        'state' => $addr->state,
                        'zipCode' => $addr->zip_code,
                        'country' => $addr->country,
                        'isDefault' => (bool) $addr->is_default,
                        'createdAt' => $this->toMongoDate($addr->created_at),
                        'updatedAt' => $this->toMongoDate($addr->updated_at),
                    ];
                })->toArray();
            $paymentMethods = $pgsql->table('payment_methods')
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($pm) use ($pgsql) {
                    $pmHexId = str_pad(dechex($pm->id), 24, '0', STR_PAD_LEFT);
                    $method = [
                        '_id' => new ObjectId($pmHexId),
                        'type' => (int) $pm->type,
                        'createdAt' => $this->toMongoDate($pm->created_at),
                        'updatedAt' => $this->toMongoDate($pm->updated_at),
                    ];

                    if ($pm->type == 1) {
                        $cc = $pgsql->table('credit_card_details')->where('payment_method_id', $pm->id)->first();
                        if ($cc) {
                            $method['creditCard'] = [
                                'cardHolderName' => $cc->card_holder_name,
                                'cardNumber' => $cc->card_number,
                                'expirationMonth' => $cc->expiration_month,
                                'expirationYear' => $cc->expiration_year,
                                'brand' => $cc->brand,
                                'lastFourDigits' => $cc->last_four_digits,
                            ];
                        }
                    } elseif ($pm->type == 2) {
                        $pix = $pgsql->table('pix_details')->where('payment_method_id', $pm->id)->first();
                        if ($pix) {
                            $method['pix'] = [
                                'qrCode' => $pix->qr_code,
                                'expirationDatetime' => $this->toMongoDate($pix->expiration_datetime),
                            ];
                        }
                    } elseif ($pm->type == 3) {
                        $boleto = $pgsql->table('bank_ticket_details')->where('payment_method_id', $pm->id)->first();
                        if ($boleto) {
                            $method['bankTicket'] = [
                                'barcode' => $boleto->barcode,
                                'url' => $boleto->url,
                                'expirationDate' => $this->toMongoDate($boleto->expiration_date),
                            ];
                        }
                    }

                    return $method;
                })->toArray();

            $cartItems = $pgsql->table('cart_items')
                ->where('cart_id', $user->cart_id)
                ->get()
                ->map(function ($item) {
                    return [
                        '_id' => new ObjectId(str_pad(dechex($item->id), 24, '0', STR_PAD_LEFT)),
                        'productId' => new ObjectId(str_pad(dechex($item->product_id), 24, '0', STR_PAD_LEFT)),
                        'createdAt' => $this->toMongoDate($item->created_at),
                        'quantity' => (int) $item->quantity,
                    ];
                })->toArray();

            $db->selectCollection('users')->insertOne([
                '_id' => $mongoId,
                'name' => $user->name,
                'email' => $user->email,
                'emailVerifiedAt' => $this->toMongoDate($user->email_verified_at),
                'password' => $user->password,
                'rememberToken' => $user->remember_token,
                'isAdmin' => (bool) $user->is_admin,
                'createdAt' => $this->toMongoDate($user->created_at),
                'updatedAt' => $this->toMongoDate($user->updated_at),
                'addresses' => $addresses,
                'paymentMethods' => $paymentMethods,
                'cart' => [
                    'addressId' => $user->cart_id ? new ObjectId(str_pad(dechex($user->cart_id), 24, '0', STR_PAD_LEFT)) : null,
                    'paymentMethodId' => $user->payment_method_id ? new ObjectId(str_pad(dechex($user->payment_method_id), 24, '0', STR_PAD_LEFT)) : null,
                    'items' => $cartItems,
                ]
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('users')->drop();
        } catch (\Throwable $e) {
            // ignore if collection does not exist
        }
    }

    private function toMongoDate($timestamp): ?UTCDateTime
    {
        if (!$timestamp) {
            return null;
        }
        if (is_string($timestamp)) {
            $timestamp = strtotime($timestamp);
        }
        return new UTCDateTime($timestamp * 1000);
    }
};
