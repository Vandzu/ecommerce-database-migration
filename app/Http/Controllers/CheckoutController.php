<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function summary(Request $request)
    {
        $address = $request->user()->cart?->address;
        $paymentMethod = $request->user()->cart?->paymentMethod;

        if (!$address) {
            return redirect()->route('checkout.addresses');
        }

        if (!$paymentMethod) {
            return redirect()->route('checkout.payment');
        }

        return Inertia::render('checkout/summary', [
            'address' => $address,
            'paymentMethod' => $paymentMethod,
        ]);
    }

    public function finalizeOrder(Request $request)
    {
        try {
            DB::beginTransaction();
            $order = Order::create([
                'user_id' => $request->user()->id,
                'address_id' => $request->user()->cart->address->id,
                'payment_method_id' => $request->user()->cart->paymentMethod->id,
                'status' => 'pending',
                'total' => $request->user()->cart->total(),
            ]);

            foreach ($request->user()->cart->cartItems as $item) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item->product_id,
                    'quantity' => $item->quantity,
                    'unit_price' => $item->product->price,
                ]);
            }

            $request->user()->cart->cartItems()->delete();
            $request->user()->cart->update(['address_id' => null, 'payment_method_id' => null]);

            DB::commit();
            return redirect()->route('orders.show', $order->id)
                ->with('toast', [
                    'type' => 'success',
                    'message' => 'Pedido realizado com sucesso!',
                ]);
        } catch (\Exception $e) {
            DB::rollBack();

            Log::error('Erro ao finalizar pedido: ' . $e->getMessage());
            return redirect()->back()
                ->withInput()
                ->with('toast', [
                    'type' => 'error',
                    'message' => 'Erro ao finalizar pedido: ' . $e->getMessage(),
                ]);
        }
    }
}
