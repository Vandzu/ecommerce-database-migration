<?php

use App\Http\Controllers\Admin\ProductsController;
use App\Http\Controllers\AdminOrderController;
use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->prefix('admin')
    ->middleware('admin')
    ->group(function () {
        Route::prefix('products')->group(function () {
            Route::get('/', [ProductsController::class, 'index'])->name('products');
            Route::get('create', [ProductsController::class, 'create'])->name('products.create');
            Route::get('/{id}/edit', [ProductsController::class, 'edit'])->name('products.edit');
            Route::post('/', [ProductsController::class, 'store'])->name('products.store');
            Route::put('/{id}', [ProductsController::class, 'update']);
            Route::delete('/{id}', [ProductsController::class, 'delete']);
        });
        Route::prefix('orders')->group(function () {
            Route::get('/', [AdminOrderController::class, 'index'])->name('admin.orders.index');
            Route::put('/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('admin.orders.updateStatus');
        });

        Route::prefix('dashboard')->group(function () {
            Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
            Route::get('/overview', [DashboardController::class, 'overview'])->name('dashboard.overview');
            Route::get('/orders-by-status', [DashboardController::class, 'ordersByStatus'])->name('dashboard.ordersByStatus');
            Route::get('/top-products', [DashboardController::class, 'topProducts'])->name('dashboard.topProducts');
            Route::get('/low-stock-products', [DashboardController::class, 'lowStockProducts'])->name('dashboard.lowStockProducts');
            Route::get('/top-customers', [DashboardController::class, 'topCustomers'])->name('dashboard.topCustomers');
        });

        Route::group(['prefix' => 'api'], function () {
            Route::prefix('products')->group(function () {
                Route::get('/', [ProductsController::class, 'indexApi']);
                Route::get('create', [ProductsController::class, 'createApi']);
            });

            Route::prefix('orders')->group(function () {
                Route::get('/', [AdminOrderController::class, 'indexApi']);
            });
        });
    });
