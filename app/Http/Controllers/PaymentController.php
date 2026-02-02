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

        $paymentMethods = $user->paymentMethods;

        return Inertia::render('checkout/payment-selection', [
            'addresses' => $user->addresses,
            'paymentMethods' => [
                'credit' => $paymentMethods
                    ->where('type', PaymentMethodEnum::CREDIT_CARD->value)
                    ->map(fn($method) => $method->creditCardDetails)
                    ->filter()
                    ->values(),

                'bankTicket' => $paymentMethods
                    ->where('type', PaymentMethodEnum::BANK_TICKET->value)
                    ->map(fn($method) => $method->bankTicketDetails)
                    ->filter()
                    ->values(),

                'pix' => $paymentMethods
                    ->where('type', PaymentMethodEnum::PIX->value)
                    ->map(fn($method) => $method->pixDetails)
                    ->filter()
                    ->values(),
            ]
        ]);
    }
}
