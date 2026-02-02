<?php

use App\Http\Controllers\AddressController;
use App\Http\Controllers\Admin\ProductsController;
use App\Http\Controllers\CartItemController;
use App\Http\Controllers\CheckoutController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\HomeDataController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PaymentMethodController;
use App\Http\Controllers\ReviewController;

Route::get('/', [HomeDataController::class, 'index'])->name('home');
Route::get('/products/search', [ProductsController::class, 'searchProducts'])->name('products.search');
Route::get('/products/{id}', [ProductsController::class, 'show'])->name('products.show');

Route::group(['middleware' => 'auth', 'prefix' => 'api'], function () {
    Route::post('cart', [CartItemController::class, 'store']);
    Route::get('/orders', [OrderController::class, 'indexApi']);
    Route::post('/review/{order_item_id}', [ReviewController::class, 'storeApi']);
    Route::put('/review/{review_id}', [ReviewController::class, 'updateApi']);
    Route::post('/payment-methods', [PaymentMethodController::class, 'storeApi']);
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/checkout/addresses', [AddressController::class, 'index'])->name('checkout.addresses');
    Route::post('/checkout/addresses', [AddressController::class, 'store'])->name('checkout.addresses.store');
    Route::put('/checkout/addresses/{address}', [AddressController::class, 'updateCheckoutAddress'])->name('checkout.addresses.update');
    Route::get('/checkout/payment', [PaymentController::class, 'index'])->name('checkout.payment');
    Route::get('/checkout/summary', [CheckoutController::class, 'summary'])->name('checkout.summary');
    Route::post('checkout/order', [CheckoutController::class, 'finalizeOrder'])->name('checkout.order');
    Route::post('/payment-methods', [PaymentMethodController::class, 'store'])->name('payment-methods.store');
    Route::put('/payment-methods/{paymentMethod}', [PaymentMethodController::class, 'updateCheckoutPaymentMethod'])->name('payment-methods.update');
    Route::post('/payment-methods/bank-ticket', [PaymentMethodController::class, 'generateBankTicketDetails'])->name('payment-methods.bank-ticket-details.generate');
    Route::post('/payment-methods/pix', [PaymentMethodController::class, 'generatePixDetails'])->name('payment-methods.pix-details.generate');
    Route::get('/orders', [OrderController::class, 'index'])->name('orders');
    Route::put('/review/{review_id}', [ReviewController::class, 'update'])->name('review.update');
    Route::post('/review/{order_item_id}', [ReviewController::class, 'store'])->name('review.store');
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';
require __DIR__ . '/admin.php';
