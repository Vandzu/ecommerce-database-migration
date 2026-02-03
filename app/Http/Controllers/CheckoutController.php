<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function summary(Request $request)
    {
        $address = collect($request->user()->addresses)->firstWhere('id', $request->user()->cart['addressId']);
        $paymentMethod = collect($request->user()->paymentMethods)->firstWhere('id', $request->user()->cart['paymentMethodId']);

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

            $user = $request->user();

            // Validate cart exists
            if (!$user->cart || !is_array($user->cart)) {
                throw new \RuntimeException('Carrinho não encontrado.');
            }

            $cartItems = $user->cart['items'] ?? [];

            if (empty($cartItems)) {
                throw new \RuntimeException('Carrinho vazio.');
            }

            $productIds = collect($cartItems)
                ->pluck('productId')
                ->filter()
                ->map(fn($id) => (string) $id)
                ->values()
                ->all();

            $products = Product::whereIn('_id', $productIds)
                ->get()
                ->keyBy(fn($product) => (string) $product->_id);

            $items = collect($cartItems)->map(function ($item) use ($products) {
                $productId = isset($item['productId']) ? (string) $item['productId'] : null;
                $product = $productId ? $products->get($productId) : null;

                if (!$product) {
                    throw new \RuntimeException('Produto não encontrado no carrinho.');
                }

                $quantity = (int) ($item['quantity'] ?? 0);

                $product->decrement('stock', $quantity);

                return [
                    'productId' => new \MongoDB\BSON\ObjectId($productId),
                    'quantity' => $quantity,
                    'unitPrice' => $product->price,
                    'product' => $product->only(['name', 'description', 'price']),
                    'createdAt' => now(),
                ];
            })->toArray();

            // Validate addresses exist
            if (!$user->addresses || !is_array($user->addresses)) {
                throw new \RuntimeException('Nenhum endereço cadastrado.');
            }

            // Validate addressId exists in cart
            if (!isset($user->cart['addressId'])) {
                throw new \RuntimeException('Endereço de entrega não selecionado.');
            }

            $address = collect($user->addresses)->firstWhere('id', $user->cart['addressId']);

            if (!$address) {
                throw new \RuntimeException('Endereço de entrega não encontrado.');
            }

            // Validate paymentMethodId exists in cart
            if (!isset($user->cart['paymentMethodId'])) {
                throw new \RuntimeException('Método de pagamento não selecionado.');
            }

            Order::create([
                'userId' => new \MongoDB\BSON\ObjectId($user->id),
                'address' => [
                    '_id' => new \MongoDB\BSON\ObjectId($address['id']),
                    'street' => $address['street'] ?? '',
                    'number' => $address['number'] ?? '',
                    'complement' => $address['complement'] ?? '',
                    'district' => $address['district'] ?? '',
                    'city' => $address['city'] ?? '',
                    'state' => $address['state'] ?? '',
                    'zipCode' => $address['zipCode'] ?? '',
                    'country' => $address['country'] ?? '',
                ],
                'paymentMethodId' => new \MongoDB\BSON\ObjectId($user->cart['paymentMethodId']),
                'status' => 'pending',
                'total' => $user->cartTotal(),
                'items' => $items,
                'createdAt' => now(),
            ]);

            $request->user()->update([
                'cart' => [
                    'items' => [],
                    'addressId' => null,
                    'paymentMethodId' => null,
                ],
            ]);

            DB::commit();
            return redirect()->route('orders')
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
