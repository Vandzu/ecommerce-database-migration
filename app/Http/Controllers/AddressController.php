<?php

namespace App\Http\Controllers;

use App\Models\Address;
use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AddressController extends Controller
{

    public function index(Request $request)
    {
        $user = $request->user();

        return Inertia::render('checkout/address-selection', [
            'addresses' => $user->addresses,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'zip_code' => 'required',
            'street' => 'required',
            'number' => 'required',
            'district' => 'required',
            'city' => 'required',
            'state' => 'required',
        ]);

        $default = false;
        if ($request->user()->addresses()->count() == 0) {
            $default = true;
        }

        $created = $request->user()->addresses()->create([
            ...$request->all(),
            'is_default' => $default
        ]);

        if ($default) {
            $request->user()
                ->cart()
                ->update(['address_id' => $created->id]);
        }

        return redirect()->route('checkout.addresses')->with('toast', [
            'type' => 'success',
            'message' => 'Endereço salvo com sucesso.',
        ]);
    }

    public function updateCheckoutAddress(Request $request, int $id)
    {
        $request->user()
            ->cart()
            ->update(['address_id' => $id]);
        return redirect()->route('checkout.payment')->with('toast', [
            'type' => 'success',
            'message' => 'Endereço salvo com sucesso.',
        ]);
    }
}
