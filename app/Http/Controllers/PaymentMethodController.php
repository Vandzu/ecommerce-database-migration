<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethodEnum;
use App\Services\BankTicketGeneratorService;
use App\Services\PixGeneratorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class PaymentMethodController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'cardHolderName' => 'required|string|max:255',
            'cardNumber' => 'required|string|min:13|max:19',
            'expirationMonth' => 'required|string|size:2',
            'expirationYear' => 'required|string|size:4',
            'brand' => 'nullable|string',
        ]);

        $lastFour = substr($request->cardNumber, -4);
        // $paymentMethod = PaymentMethod::create([
        //     'user_id' => $request->user()->id,
        //     'type' => PaymentMethodEnum::CREDIT_CARD->value,
        // ]);

        // CreditCardDetail::create([
        //     'cardHolderName' => $request->cardHolderName,
        //     'cardNumber' => Crypt::encryptString($request->cardNumber),
        //     'expirationMonth' => $request->expirationMonth,
        //     'expirationYear' => $request->expirationYear,
        //     'brand' => $request->brand,
        //     'lastFourDigits' => $lastFour,
        //     'paymentMethodId' => $paymentMethod->id
        // ]);

        $request->user()->update([
            'paymentMethods' => [
                ...$request->user()->paymentMethods,
                [
                    'id' => new \MongoDB\BSON\ObjectId(),
                    'createdAt' => now(),
                    'updatedAt' => now(),
                    'type' => PaymentMethodEnum::CREDIT_CARD->value,
                    'creditCard' => [
                        'cardHolderName' => $request->cardHolderName,
                        'cardNumber' => Crypt::encryptString($request->cardNumber),
                        'expirationMonth' => $request->expirationMonth,
                        'expirationYear' => $request->expirationYear,
                        'brand' => $request->brand,
                        'lastFourDigits' => $lastFour,
                    ],
                ],
            ],
        ]);

        return redirect()->back()->with('success', 'Método de pagamento salvo com sucesso.');
    }

    public function index()
    {
        $methods = Auth::user()->paymentMethods;
        return inertia('Checkout/PaymentSelection', [
            'paymentMethods' => $methods,
        ]);
    }

    public function updateCheckoutPaymentMethod(Request $request, string $id)
    {
        $cart = $request->user()->cart;
        $request->user()->update([
            'cart' =>
            [
                ...$cart,
                'paymentMethodId' => new \MongoDB\BSON\ObjectId($id),
            ]
        ]);
        return redirect()->route('checkout.summary')->with('toast', [
            'type' => 'success',
            'message' => 'Método de pagamento atualizado com sucesso.'
        ]);
    }

    public function generateBankTicketDetails(Request $request, BankTicketGeneratorService $bankTicketService)
    {
        try {
            DB::beginTransaction();
            $bankTicket = $bankTicketService->generate();
            $request->user()->update([
                'paymentMethods' => [
                    ...$request->user()->paymentMethods,
                    [
                        'id' => new \MongoDB\BSON\ObjectId(),
                        'createdAt' => now(),
                        'updatedAt' => now(),
                        'type' => PaymentMethodEnum::BANK_TICKET->value,
                        'bankTicket' => [
                            ...$bankTicket,
                            'expirationDate' => new \MongoDB\BSON\UTCDateTime($bankTicket['expirationDate']->getTimestamp() * 1000),
                        ],
                    ],
                ],
            ]);
            DB::commit();
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'success',
                'message' => 'Boleto salvo com sucesso.'
            ]);
        } catch (\Throwable $th) {
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'error',
                'message' => $th->getMessage()
            ]);
        }
    }

    public function generatePixDetails(Request $request, PixGeneratorService $pixGenerator)
    {
        try {
            DB::beginTransaction();
            $pixData = $pixGenerator->generate();

            $request->user()->update([
                'paymentMethods' => [
                    ...$request->user()->paymentMethods,
                    [
                        'id' => new \MongoDB\BSON\ObjectId(),
                        'createdAt' => now(),
                        'updatedAt' => now(),
                        'type' => PaymentMethodEnum::PIX->value,
                        'pix' => [
                            ...$pixData,
                            'expirationDatetime' => new \MongoDB\BSON\UTCDateTime($pixData['expirationDatetime']->getTimestamp() * 1000),
                        ]
                    ],
                ],
            ]);

            DB::commit();
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'success',
                'message' => 'Pix gerado com sucesso.'
            ]);
        } catch (\Throwable $th) {
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'error',
                'message' => $th->getMessage()
            ]);
        }
    }

    public function storeApi(Request $request)
    {
        $request->validate([
            'cardHolderName' => 'required|string|max:255',
            'cardNumber' => 'required|string|min:13|max:19',
            'expirationMonth' => 'required|string|size:2',
            'expirationYear' => 'required|string|size:4',
            'brand' => 'nullable|string',
        ]);

        $lastFour = substr($request->cardNumber, -4);

        $request->user()->update([
            'paymentMethods' => [
                ...$request->user()->paymentMethods,
                [
                    'id' => new \MongoDB\BSON\ObjectId(),
                    'createdAt' => now(),
                    'updatedAt' => now(),
                    'type' => PaymentMethodEnum::CREDIT_CARD->value,
                    'creditCard' => [
                        'cardHolderName' => $request->cardHolderName,
                        'cardNumber' => Crypt::encryptString($request->cardNumber),
                        'expirationMonth' => $request->expirationMonth,
                        'expirationYear' => $request->expirationYear,
                        'brand' => $request->brand,
                        'lastFourDigits' => $lastFour,
                    ],
                ],
            ],
        ]);

        return response()->json(['message' => 'Payment method saved successfully.']);
    }
}
