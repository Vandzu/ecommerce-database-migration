<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethodEnum;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $paymentMethods = collect($user->paymentMethods);

        return Inertia::render('checkout/payment-selection', [
            'addresses' => $user->addresses,
            'paymentMethods' => [
                'creditCard' => $paymentMethods
                    ->where('type', PaymentMethodEnum::CREDIT_CARD->value)
                    ->filter(fn ($method) => isset($method['creditCard']))
                    ->map(fn ($method) => [
                        ...$method['creditCard'],
                        'id' => $method['id']->__toString(),
                    ])
                    ->values(),

                'bankTicket' => $paymentMethods
                    ->where('type', PaymentMethodEnum::BANK_TICKET->value)
                    ->filter(fn ($method) => isset($method['bankTicket']))
                    ->map(fn ($method) => [
                        ...$method['bankTicket'],
                        'id' => $method['id']->__toString(),
                    ])
                    ->values(),

                'pix' => $paymentMethods
                    ->where('type', PaymentMethodEnum::PIX->value)
                    ->filter(fn ($method) => isset($method['pix']))
                    ->map(fn ($method) => [
                        ...$method['pix'],
                        'id' => $method['id']->__toString(),
                    ])
                    ->values(),
            ]
        ]);
    }
}
