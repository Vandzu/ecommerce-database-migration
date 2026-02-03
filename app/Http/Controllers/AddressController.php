<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class AddressController extends Controller
{

    public function index(Request $request)
    {
        $user = $request->user();

        return Inertia::render('checkout/address-selection', [
            'addresses' => collect($user->addresses)->map(fn($address) => [
                ...$address,
                'id' => $address['id']->__toString(),
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'zipCode' => 'required',
            'street' => 'required',
            'number' => 'required',
            'district' => 'required',
            'city' => 'required',
            'state' => 'required',
        ]);

        $default = false;
        if (count($request->user()->addresses) == 0) {
            $default = true;
        }

        $created = $request->user()->update([
            'addresses' => [
                ...$request->user()->addresses,
                [
                    'id' => new \MongoDB\BSON\ObjectId(),
                    ...$request->all(),
                    'isDefault' => $default,
                    'createdAt' => now(),
                    'updatedAt' => now(),
                ],
            ],
        ]);

        if ($default) {
            $request->user()
                ->update([
                    'cart' => [
                        'addressId' => $created->addresses[count($created->addresses) - 1]['_id']
                    ]
                ]);
        }

        return redirect()->route('checkout.addresses')->with('toast', [
            'type' => 'success',
            'message' => 'Endereço salvo com sucesso.',
        ]);
    }

    public function updateCheckoutAddress(Request $request, string $id)
    {
        $cart = $request->user()->cart;
        $request->user()
            ->update([
                'cart' => [
                    ...$cart,
                    'addressId' => new \MongoDB\BSON\ObjectId($id)
                ]
            ]);
        return redirect()->route('checkout.payment')->with('toast', [
            'type' => 'success',
            'message' => 'Endereço salvo com sucesso.',
        ]);
    }
}
